import type { Payload, PayloadRequest } from 'payload'

import type { Booking, BookingMonth } from '@/domain/booking'
import { logger } from '@/lib/logger'
import { NotionNotConnectedError } from '@/lib/notion/client'
import { listBookingMonths } from '@/lib/notion/months'
import { getBookings } from '@/lib/notion/queries'

class MissingSheetError extends Error {}

export type Loaded<T> = { state: 'ok'; data: T } | { state: 'disconnected' } | { state: 'error' }

export async function fromNotion<T>(what: string, load: () => Promise<T>): Promise<Loaded<T>> {
  try {
    return { state: 'ok', data: await load() }
  } catch (error) {
    if (error instanceof NotionNotConnectedError || error instanceof MissingSheetError) return { state: 'disconnected' }
    logger.error(`${what}: notion query failed`, { error: String(error) })
    return { state: 'error' }
  }
}

export type MonthSheet = { months: BookingMonth[]; month: BookingMonth; bookings: Booking[] }

// The latest month sheet is found automatically; the saved link is only a fallback when discovery finds nothing.
export async function resolveBookingMonths(payload: Payload): Promise<BookingMonth[]> {
  const months = await listBookingMonths().catch((error: unknown) => {
    if (error instanceof NotionNotConnectedError) throw error
    logger.warn('booking months: discovery failed', { error: String(error) })
    return []
  })
  if (months.length > 0) return months
  const settings = await payload.findGlobal({ slug: 'booking-settings', depth: 0, overrideAccess: true })
  const saved = settings.bookingsDataSourceId
  return saved ? [{ pageId: saved, key: 'saved', dataSourceId: saved }] : []
}

function pick(months: BookingMonth[], key?: string | null): BookingMonth | null {
  return (key ? months.find((month) => month.key === key) : undefined) ?? months[0] ?? null
}

export async function findMonth(payload: Payload, key?: string | null): Promise<BookingMonth | null> {
  return pick(await resolveBookingMonths(payload), key)
}

export async function loadMonthSheet(req: PayloadRequest, key?: string | null): Promise<Loaded<MonthSheet>> {
  return fromNotion('bookings', async () => {
    const months = await resolveBookingMonths(req.payload)
    const month = pick(months, key)
    if (!month) throw new MissingSheetError()
    return { months, month, bookings: await getBookings(month.dataSourceId) }
  })
}

export async function loadMonthBookings(req: PayloadRequest): Promise<Loaded<Booking[]>> {
  const loaded = await loadMonthSheet(req)
  return loaded.state === 'ok' ? { state: 'ok', data: loaded.data.bookings } : loaded
}

export type MonthBookings = { month: string; bookings: Booking[] }

const SHEETS_AT_ONCE = 4

// Each month lives in its own sheet; months without one are simply absent from the result.
export async function loadMonthsBookings(req: Pick<PayloadRequest, 'payload'>, keys: string[]): Promise<Loaded<MonthBookings[]>> {
  return fromNotion('bookings', async () => {
    const wanted = new Set(keys)
    const months = (await resolveBookingMonths(req.payload)).filter((month) => wanted.has(month.key))
    const loaded: MonthBookings[] = []
    for (let start = 0; start < months.length; start += SHEETS_AT_ONCE) {
      const batch = months.slice(start, start + SHEETS_AT_ONCE)
      const sheets = await Promise.all(batch.map(async (month) => ({ month: month.key, bookings: await getBookings(month.dataSourceId) })))
      loaded.push(...sheets)
    }
    return loaded.sort((a, b) => a.month.localeCompare(b.month))
  })
}

export function dataOf<T>(loaded: Loaded<T>): T | null {
  return loaded.state === 'ok' ? loaded.data : null
}
