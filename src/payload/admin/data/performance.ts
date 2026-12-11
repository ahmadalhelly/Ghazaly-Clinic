import type { Booking } from '@/domain/booking'

export type Tally = {
  bookings: number
  confirmed: number
  attended: number
  noShow: number
  operations: number
  cancelled: number
}

export type Rates = { attendanceRate: number | null; conversionRate: number | null }

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : null)

export function tally(bookings: Booking[]): Tally & Rates {
  const attended = bookings.filter((booking) => booking.attendance === 'attended').length
  const noShow = bookings.filter((booking) => booking.attendance === 'noShow').length
  const operations = bookings.filter((booking) => booking.outcome === 'done').length
  return {
    bookings: bookings.length,
    confirmed: bookings.filter((booking) => booking.status === 'confirmed' || booking.attendance === 'attended').length,
    attended,
    noShow,
    operations,
    cancelled: bookings.filter((booking) => booking.status === 'cancelled').length,
    attendanceRate: percent(attended, attended + noShow),
    conversionRate: percent(operations, attended),
  }
}

export type ModeratorRow = Tally & Rates & { name: string }

export const UNASSIGNED = 'غير مسجّل'

export function byModerator(bookings: Booking[]): ModeratorRow[] {
  const groups = new Map<string, Booking[]>()
  for (const booking of bookings) {
    const name = booking.registeredBy?.trim() || UNASSIGNED
    groups.set(name, [...(groups.get(name) ?? []), booking])
  }
  return [...groups].map(([name, own]) => ({ name, ...tally(own) })).sort((a, b) => b.operations - a.operations || b.bookings - a.bookings)
}
