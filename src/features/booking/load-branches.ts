import config from '@payload-config'
import { getPayload } from 'payload'

import type { Branch, BranchId, BranchSchedule } from '@/domain/branch'
import type { Closure } from '@/domain/closure'
import type { ProcedurePrice } from '@/domain/procedure'
import { addDays, openDates, toCairoDate } from '@/lib/dates'
import { logger } from '@/lib/logger'
import { standIn, toPicture } from '@/lib/media'
import { getClosures, getProcedurePrices, getSchedules } from '@/lib/notion/queries'
import { getSiteSettings } from '@/payload/content'

import { consultationFees } from './consultation-fees'
import { FALLBACK_FEES, FALLBACK_SCHEDULES } from './schedule-fallback'
import { daysLabel, describeDate, shortHours } from './schedule-text'

const BRANCH_ORDER: BranchId[] = ['tanta', 'tagamoa', 'online']
const SHOWN_DATES = 7
const NOTION_TIMEOUT_MS = 4_000
const RETRY_AFTER_FAILURE_MS = 5 * 60_000

const PHOTOS: Record<BranchId, string> = { tanta: 'branch-tanta', tagamoa: 'branch-cairo', online: 'branch-online' }

let notionDownUntil = 0

// A page render must never wait on Notion for long: after a failure the site keeps using
// the last known schedule for a few minutes instead of retrying on every visit.
async function fromNotion<T>(read: () => Promise<T>, fallback: T, what: string): Promise<T> {
  if (Date.now() < notionDownUntil) return fallback
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), NOTION_TIMEOUT_MS)
  })
  try {
    return await Promise.race([read(), timeout])
  } catch (error) {
    notionDownUntil = Date.now() + RETRY_AFTER_FAILURE_MS
    logger.warn('notion unavailable, using fallback', { what, error: String(error) })
    return fallback
  } finally {
    clearTimeout(timer)
  }
}

export type BookingData = { branches: Branch[]; schedulesFromNotion: boolean }

export async function loadBranches(now = new Date()): Promise<BookingData> {
  const payload = await getPayload({ config })
  const [settings, bookingSettings, schedules, closures, prices] = await Promise.all([
    getSiteSettings(),
    payload.findGlobal({ slug: 'booking-settings', depth: 0, overrideAccess: true }),
    fromNotion<BranchSchedule[] | null>(getSchedules, null, 'schedules'),
    fromNotion<Closure[]>(getClosures, [], 'closures'),
    fromNotion<ProcedurePrice[]>(getProcedurePrices, [], 'prices'),
  ])

  const scheduleList = schedules?.length ? schedules : FALLBACK_SCHEDULES
  const fees = { ...FALLBACK_FEES, ...consultationFees(prices) }
  const horizon = bookingSettings.horizonDays ?? 21
  // Bookings start tomorrow: same-day slots are handled by phone.
  const firstDay = addDays(toCairoDate(now), 1)

  const branches = BRANCH_ORDER.flatMap((id): Branch[] => {
    const schedule = scheduleList.find((entry) => entry.branch === id)
    const profile = settings[id]
    if (!schedule || !profile?.name) return []
    return [
      {
        id,
        name: profile.name,
        term: profile.term ?? '',
        place: profile.place ?? '',
        address: profile.address ?? '',
        mapUrl: 'mapUrl' in profile && profile.mapUrl ? profile.mapUrl : null,
        photo: toPicture(profile.photo, standIn(PHOTOS[id], `فرع ${profile.name}`)),
        daysLabel: daysLabel(schedule.days),
        hours: shortHours(schedule.hours),
        consultationFee: fees[id] ?? null,
        openDates: openDates(schedule, closures, firstDay, horizon).slice(0, SHOWN_DATES).map(describeDate),
      },
    ]
  })

  return { branches, schedulesFromNotion: schedules !== null && schedules.length > 0 }
}
