'use server'

import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload, type Payload } from 'payload'

import { logger } from '@/lib/logger'
import { createRateLimiter } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'
import { notifyTeam } from '@/payload/alerts/notify-team'

import { bookingSchema, type BookingInput, type BookingResult } from './booking-schema'
import { loadBranches } from './load-branches'
import { sendSiteEvent } from './n8n-client'

const perIp = createRateLimiter({ limit: 5, windowMs: 10 * 60_000 })
const perPhone = createRateLimiter({ limit: 3, windowMs: 60 * 60_000 })

export async function submitBooking(input: BookingInput): Promise<BookingResult> {
  const parsed = bookingSchema.safeParse(input)
  if (!parsed.success) return { ok: false, reason: 'invalid' }
  const booking = parsed.data
  if (booking.website) return { ok: true }

  if (!perIp(clientIp(await headers())) || !perPhone(booking.phone)) return { ok: false, reason: 'busy' }

  // The branch, its hours and the allowed dates come from the server, never from the form.
  const { branches } = await loadBranches()
  const branch = branches.find((entry) => entry.id === booking.branch)
  const date = branch?.openDates.find((entry) => entry.iso === booking.date)
  if (!branch || !date) return { ok: false, reason: 'date' }

  const payload = await getPayload({ config })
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
    },
    booking.requestId,
  )
  if (!sent) return { ok: false, reason: 'send' }

  await closeDraft(payload, booking.requestId)
  await notifyTeam(payload, 'bookingRequested', { title: `حجز جديد من الموقع · ${branch.name}`, link: '/admin/bookings' })
  return { ok: true }
}

async function closeDraft(payload: Payload, draftKey: string): Promise<void> {
  try {
    await payload.update({
      collection: 'booking-drafts',
      where: { draftKey: { equals: draftKey }, status: { equals: 'open' } },
      data: { status: 'booked' },
      overrideAccess: true,
    })
  } catch (error) {
    logger.warn('booking draft not closed', { error: String(error) })
  }
}
