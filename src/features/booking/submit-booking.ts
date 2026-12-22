'use server'

import config from '@payload-config'
import { cookies, headers } from 'next/headers'
import { after } from 'next/server'
import { getPayload, type Payload } from 'payload'

import type { Device } from '@/domain/visit'
import { logger } from '@/lib/logger'
import { createRateLimiter } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'
import { notifyTeam } from '@/payload/alerts/notify-team'
import { attributionOf, saveVisitNow, type Attribution } from '@/payload/visits/record-visit'
import { declinesTracking, deviceOf, visitorKey } from '@/payload/visits/visitor'

import { bookingSchema, type BookingInput, type BookingResult } from './booking-schema'
import { loadBranches } from './load-branches'
import { sendSiteEvent } from './n8n-client'
import { reportConversion } from './report-conversion'

const perIp = createRateLimiter({ limit: 5, windowMs: 10 * 60_000 })
const perPhone = createRateLimiter({ limit: 3, windowMs: 60 * 60_000 })

export async function submitBooking(input: BookingInput): Promise<BookingResult> {
  const parsed = bookingSchema.safeParse(input)
  if (!parsed.success) return { ok: false, reason: 'invalid' }
  const booking = parsed.data
  if (booking.website) return { ok: true }

  const requestHeaders = await headers()
  const ip = clientIp(requestHeaders)
  if (!perIp(ip) || !perPhone(booking.phone)) return { ok: false, reason: 'busy' }

  // The branch, its hours and the allowed dates come from the server, never from the form.
  const { branches } = await loadBranches()
  const branch = branches.find((entry) => entry.id === booking.branch)
  const date = branch?.openDates.find((entry) => entry.iso === booking.date)
  if (!branch || !date) return { ok: false, reason: 'date' }

  const payload = await getPayload({ config })
  const userAgent = requestHeaders.get('user-agent') ?? ''
  const tracked = !declinesTracking(requestHeaders)
  const visitor = visitorKey(ip, userAgent)
  const attribution = tracked ? await attributionOf(visitor).catch(() => null) : null
  const sent = await sendSiteEvent(
    payload,
    {
      name: 'booking.requested',
      branch: branch.id,
      branchName: branch.name,
      date: date.iso,
      dateLabel: date.label,
      hours: branch.hours,
      patientName: booking.name,
      phone: `+2${booking.phone}`,
      procedure: booking.procedure ?? '',
      utmSource: booking.utmSource ?? '',
      utmCampaign: booking.utmCampaign ?? '',
      trafficChannel: attribution?.channel ?? 'direct',
      landingPage: attribution?.landing ?? '',
    },
    booking.requestId,
  )
  if (!sent) return { ok: false, reason: 'send' }

  const isStaff = (await cookies()).has('payload-token')
  if (tracked && !isStaff) after(() => reportConversion(payload, { eventId: booking.requestId, ip, userAgent, click: booking.adClick }))

  await Promise.all([closeDraft(payload, booking.requestId), tracked && recordBooking(visitor, deviceOf(userAgent), attribution)])
  await notifyTeam(payload, 'bookingRequested', { title: `حجز جديد من الموقع · ${branch.name}`, link: '/admin/bookings' })
  return { ok: true }
}

async function closeDraft(payload: Payload, draftKey: string): Promise<void> {
  try {
    await payload.update({
      collection: 'booking-drafts',
      where: { draftKey: { equals: draftKey }, status: { in: ['open', 'contacted'] } },
      data: { status: 'booked' },
      overrideAccess: true,
    })
  } catch (error) {
    logger.warn('booking draft not closed', { error: String(error) })
  }
}

function recordBooking(visitor: string, device: Device, attribution: Attribution | null): Promise<void> {
  return saveVisitNow({
    kind: 'booking',
    path: attribution?.landing ?? '/',
    specialty: null,
    visitor,
    channel: attribution?.channel ?? 'direct',
    source: attribution?.source ?? null,
    campaign: attribution?.campaign ?? null,
    device,
  })
}
