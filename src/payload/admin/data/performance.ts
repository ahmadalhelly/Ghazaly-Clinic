import type { Booking, BookingSource } from '@/domain/booking'

export type Tally = {
  bookings: number
  confirmed: number
  attended: number
  noShow: number
  operations: number
  cancelled: number
}

export type Rates = { attendanceRate: number | null; conversionRate: number | null }

export type SourceCounts = Partial<Record<BookingSource, number>>

export type ModeratorTally = Tally & { name: string }

// Per-month counts only: the reports page never sends a patient's booking to the browser.
export type MonthStats = { month: string; tally: Tally; moderators: ModeratorTally[]; sources: SourceCounts }

const EMPTY: Tally = { bookings: 0, confirmed: 0, attended: 0, noShow: 0, operations: 0, cancelled: 0 }

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : null)

export const UNASSIGNED = 'غير مسجّل'

const cameIn = (booking: Booking) => booking.attendance === 'attended' || booking.outcome === 'done'

export function tally(bookings: Booking[]): Tally {
  return {
    bookings: bookings.length,
    confirmed: bookings.filter((booking) => booking.status === 'confirmed' || cameIn(booking)).length,
    attended: bookings.filter(cameIn).length,
    noShow: bookings.filter((booking) => booking.attendance === 'noShow' && !cameIn(booking)).length,
    operations: bookings.filter((booking) => booking.outcome === 'done').length,
    cancelled: bookings.filter((booking) => booking.status === 'cancelled').length,
  }
}

export function rates(counts: Tally): Rates {
  return { attendanceRate: percent(counts.attended, counts.attended + counts.noShow), conversionRate: percent(counts.operations, counts.attended) }
}

export function addTallies(rows: Tally[]): Tally {
  return rows.reduce<Tally>(
    (sum, row) => ({
      bookings: sum.bookings + row.bookings,
      confirmed: sum.confirmed + row.confirmed,
      attended: sum.attended + row.attended,
      noShow: sum.noShow + row.noShow,
      operations: sum.operations + row.operations,
      cancelled: sum.cancelled + row.cancelled,
    }),
    EMPTY,
  )
}

export function countSources(bookings: Booking[]): SourceCounts {
  const counts: SourceCounts = {}
  for (const booking of bookings) counts[booking.source] = (counts[booking.source] ?? 0) + 1
  return counts
}

export function addSources(rows: SourceCounts[]): SourceCounts {
  const sum: SourceCounts = {}
  for (const row of rows) for (const [source, count] of Object.entries(row) as [BookingSource, number][]) sum[source] = (sum[source] ?? 0) + count
  return sum
}

export function monthStats(month: string, bookings: Booking[]): MonthStats {
  const groups = new Map<string, Booking[]>()
  for (const booking of bookings) {
    const name = booking.registeredBy?.trim() || UNASSIGNED
    groups.set(name, [...(groups.get(name) ?? []), booking])
  }
  return { month, tally: tally(bookings), moderators: [...groups].map(([name, own]) => ({ name, ...tally(own) })), sources: countSources(bookings) }
}

export type ModeratorRow = Tally & Rates & { name: string }

export function byModerator(stats: MonthStats[]): ModeratorRow[] {
  const groups = new Map<string, Tally[]>()
  for (const row of stats.flatMap((month) => month.moderators)) groups.set(row.name, [...(groups.get(row.name) ?? []), row])
  return [...groups]
    .map(([name, rows]) => {
      const counts = addTallies(rows)
      return { name, ...counts, ...rates(counts) }
    })
    .sort((a, b) => b.operations - a.operations || b.bookings - a.bookings)
}
