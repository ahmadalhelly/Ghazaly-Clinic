import type { Booking } from '@/domain/booking'

import { normalizeText } from '../text-search'
import { cameIn, type CaseEntry } from './performance'
import type { MonthBookings } from './notion'

const KEY_DIGITS = 9

// A cell may hold several numbers ("010…///011…", "+966 56 …ــــ011…") written with spaces, prefixes or Arabic digits.
export function phoneKeys(phone: string): string[] {
  return normalizeText(phone)
    .split(/[^\d\s+]+/)
    .map((part) => part.replace(/\D/g, ''))
    .filter((digits) => digits.length >= 7)
    .map((digits) => digits.slice(-KEY_DIGITS))
}

type Row = { booking: Booking; month: string }

// An exam counts in the month the patient came in, an operation in the month it was done. A case that never came in
// lives in its latest month. Who registered and where the case came from always follow the first row.
function entries(rows: Row[]): { month: string; entry: CaseEntry }[] {
  const first = rows[0]?.booking
  const last = rows[rows.length - 1]
  if (!first || !last) return []
  const exam = rows.find((row) => row.booking.attendance === 'attended') ?? rows.find((row) => cameIn(row.booking))
  const operation = rows.find((row) => row.booking.outcome === 'done')
  const home = exam ?? last
  const credit = { registeredBy: first.registeredBy, source: first.source }
  const operatedAtHome = operation?.month === home.month
  const result: { month: string; entry: CaseEntry }[] = [
    {
      month: home.month,
      entry: {
        ...home.booking,
        ...credit,
        attendance: exam ? 'attended' : home.booking.attendance,
        outcome: operatedAtHome ? 'done' : home.booking.outcome === 'done' ? 'unknown' : home.booking.outcome,
      },
    },
  ]
  if (operation && !operatedAtHome) {
    result.push({ month: operation.month, entry: { ...operation.booking, ...credit, attendance: 'attended', outcome: 'done', carriedOver: true } })
  }
  return result
}

// Rows that share a phone, across months or inside one sheet, are one patient's case.
export function mergeCases(sheets: MonthBookings[]): { month: string; bookings: CaseEntry[] }[] {
  const groups: Row[][] = []
  const groupOf = new Map<string, Row[]>()

  for (const sheet of sheets) {
    for (const booking of sheet.bookings) {
      const keys = phoneKeys(booking.phone)
      const found = [...new Set(keys.map((key) => groupOf.get(key)).filter((group) => group !== undefined))]
      const group = found[0] ?? []
      if (!found.length) groups.push(group)
      for (const other of found.slice(1)) {
        group.push(...other.splice(0))
        for (const [key, value] of groupOf) if (value === other) groupOf.set(key, group)
      }
      group.push({ booking, month: sheet.month })
      for (const key of keys) groupOf.set(key, group)
    }
  }

  const order = new Map(sheets.map((sheet, index) => [sheet.month, index]))
  const placed = groups.flatMap((rows) => entries(rows.sort((a, b) => (order.get(a.month) ?? 0) - (order.get(b.month) ?? 0))))
  return sheets.map((sheet) => ({ month: sheet.month, bookings: placed.filter((row) => row.month === sheet.month).map((row) => row.entry) }))
}
