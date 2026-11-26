import type { PayloadRequest } from 'payload'

import type { Booking } from '@/domain/booking'
import { logger } from '@/lib/logger'
import { NotionNotConnectedError } from '@/lib/notion/client'
import { getBookings } from '@/lib/notion/queries'

export type Loaded<T> = { state: 'ok'; data: T } | { state: 'disconnected' } | { state: 'error' }

export async function fromNotion<T>(what: string, load: () => Promise<T>): Promise<Loaded<T>> {
  try {
    return { state: 'ok', data: await load() }
  } catch (error) {
    if (error instanceof NotionNotConnectedError) return { state: 'disconnected' }
    logger.error(`${what}: notion query failed`, { error: String(error) })
    return { state: 'error' }
  }
}

export async function loadMonthBookings(req: PayloadRequest): Promise<Loaded<Booking[]>> {
  const settings = await req.payload.findGlobal({ slug: 'booking-settings', depth: 0, overrideAccess: true, req })
  const dataSourceId = settings.bookingsDataSourceId
  if (!dataSourceId) return { state: 'disconnected' }
  return fromNotion('bookings', () => getBookings(dataSourceId))
}

export function dataOf<T>(loaded: Loaded<T>): T | null {
  return loaded.state === 'ok' ? loaded.data : null
}
