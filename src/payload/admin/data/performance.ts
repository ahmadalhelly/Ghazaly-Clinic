import type { Booking, BookingSource } from '@/domain/booking'

// A carried-over entry is an operation done this month for a patient whose exam was counted in an earlier month.
export type CaseEntry = Booking & { carriedOver?: true }

export type Tally = {
  bookings: number
  confirmed: number
  due: number
  attended: number
  noShow: number
  unrecorded: number
  operations: number
  cancelled: number
}

export type Rates = { attendanceRate: number | null; conversionRate: number | null }

export type SourceCounts = Partial<Record<BookingSource, number>>

export type CaseState = 'operated' | 'attended' | 'noShow' | 'postponed' | 'cancelled' | 'waiting'

// Only what the list under each moderator shows: no phone or notes leave the server.
export type ReportCase = { id: string; patient: string; date: string | null; state: CaseState; carriedOver: boolean }

export type ModeratorTally = Tally & { name: string; cases: ReportCase[] }

export type MonthStats = { month: string; tally: Tally; moderators: ModeratorTally[]; sources: SourceCounts }

const EMPTY: Tally = { bookings: 0, confirmed: 0, due: 0, attended: 0, noShow: 0, unrecorded: 0, operations: 0, cancelled: 0 }

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : null)

export const UNASSIGNED = 'غير مسجّل'

export const cameIn = (booking: Booking) => booking.attendance === 'attended' || booking.outcome === 'done'

// A booking counts toward attendance once its exam day has passed, unless it was cancelled or postponed.
export const isDue = (booking: Booking, today: string) =>
  cameIn(booking) ||
  booking.attendance === 'noShow' ||
  (booking.status !== 'cancelled' && booking.attendance !== 'postponed' && !!booking.date && booking.date < today)

export function tally(entries: CaseEntry[], today: string): Tally {
  const bookings = entries.filter((entry) => !entry.carriedOver)
  const due = bookings.filter((booking) => isDue(booking, today))
  return {
    bookings: bookings.length,
    confirmed: bookings.filter((booking) => booking.status === 'confirmed' || cameIn(booking)).length,
    due: due.length,
    attended: due.filter(cameIn).length,
    noShow: due.filter((booking) => booking.attendance === 'noShow' && !cameIn(booking)).length,
    unrecorded: due.filter((booking) => booking.attendance === 'unknown' && !cameIn(booking)).length,
    operations: entries.filter((entry) => entry.outcome === 'done').length,
    cancelled: bookings.filter((booking) => booking.status === 'cancelled').length,
  }
}

export function rates(counts: Tally): Rates {
  return { attendanceRate: percent(counts.attended, counts.due), conversionRate: percent(counts.operations, counts.attended) }
}

export function addTallies(rows: Tally[]): Tally {
  return rows.reduce<Tally>(
    (sum, row) => ({
      bookings: sum.bookings + row.bookings,
      confirmed: sum.confirmed + row.confirmed,
      due: sum.due + row.due,
      attended: sum.attended + row.attended,
      noShow: sum.noShow + row.noShow,
      unrecorded: sum.unrecorded + row.unrecorded,
      operations: sum.operations + row.operations,
      cancelled: sum.cancelled + row.cancelled,
    }),
    EMPTY,
  )
}

export function countSources(entries: CaseEntry[]): SourceCounts {
  const counts: SourceCounts = {}
  for (const booking of entries.filter((entry) => !entry.carriedOver)) counts[booking.source] = (counts[booking.source] ?? 0) + 1
  return counts
}

export function addSources(rows: SourceCounts[]): SourceCounts {
  const sum: SourceCounts = {}
  for (const row of rows) for (const [source, count] of Object.entries(row) as [BookingSource, number][]) sum[source] = (sum[source] ?? 0) + count
  return sum
}

function stateOf(entry: CaseEntry): CaseState {
  if (entry.outcome === 'done') return 'operated'
  if (cameIn(entry)) return 'attended'
  if (entry.status === 'cancelled') return 'cancelled'
  if (entry.attendance === 'noShow' || entry.attendance === 'postponed') return entry.attendance
  return 'waiting'
}

const reportCase = (entry: CaseEntry): ReportCase => ({
  id: entry.notionPageId,
  patient: entry.name,
  date: entry.date,
  state: stateOf(entry),
  carriedOver: entry.carriedOver === true,
})

export function monthStats(month: string, bookings: CaseEntry[], today: string): MonthStats {
  const groups = new Map<string, CaseEntry[]>()
  for (const booking of bookings) {
    const name = booking.registeredBy?.trim() || UNASSIGNED
    groups.set(name, [...(groups.get(name) ?? []), booking])
  }
  return {
    month,
    tally: tally(bookings, today),
    moderators: [...groups].map(([name, own]) => ({ name, ...tally(own, today), cases: own.map(reportCase) })),
    sources: countSources(bookings),
  }
}

export type ModeratorRow = Tally & Rates & { name: string; cases: ReportCase[] }

export function byModerator(stats: MonthStats[]): ModeratorRow[] {
  const groups = new Map<string, ModeratorTally[]>()
  for (const row of stats.flatMap((month) => month.moderators)) groups.set(row.name, [...(groups.get(row.name) ?? []), row])
  return [...groups]
    .map(([name, rows]) => {
      const counts = addTallies(rows)
      return { name, ...counts, ...rates(counts), cases: rows.flatMap((row) => row.cases) }
    })
    .sort((a, b) => b.operations - a.operations || b.bookings - a.bookings)
}
