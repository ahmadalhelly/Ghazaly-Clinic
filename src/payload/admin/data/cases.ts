import { caseOwner, type Booking } from '@/domain/booking'

import { normalizeText } from '../text-search'
import type { MonthBookings } from './notion'
import { cameIn, type CaseEntry } from './performance'

const KEY_DIGITS = 9

// A cell may hold several numbers ("010…///011…", "+966 56 …ــــ011…") written with spaces, prefixes or Arabic digits.
export function phoneKeys(phone: string): string[] {
  return normalizeText(phone)
    .split(/[^\d\s+]+/)
    .map((part) => part.replace(/\D/g, ''))
    .filter((digits) => digits.length >= 7)
    .map((digits) => digits.slice(-KEY_DIGITS))
}

// The first two names are enough: sheets often add or drop the family name.
export function nameKey(name: string): string {
  return normalizeText(name)
    .replace(/[^\p{L}\s]/gu, ' ')
    .replace(/عبد\s+/g, 'عبد')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .join(' ')
}

const caseKeys = (booking: Booking) => {
  const name = nameKey(booking.name)
  return phoneKeys(booking.phone).map((phone) => `${phone}|${name}`)
}

export type LookAlike = 'samePhone' | 'sameName'

// Same phone and same name is the same patient. When only one of the two matches, a person has to look.
export function lookAlike(a: Booking, b: Booking): LookAlike | null {
  const aPhones = phoneKeys(a.phone)
  const bPhones = phoneKeys(b.phone)
  const aName = nameKey(a.name)
  const sameName = aName === nameKey(b.name)
  if (bPhones.some((key) => aPhones.includes(key))) return sameName ? null : 'samePhone'
  return sameName && aName.includes(' ') && aPhones.length > 0 && bPhones.length > 0 ? 'sameName' : null
}

export function lookAlikePairs(bookings: Booking[]): { first: Booking; second: Booking; match: LookAlike }[] {
  return bookings.flatMap((first, index) =>
    bookings.slice(index + 1).flatMap((second) => {
      const match = lookAlike(first, second)
      return match ? [{ first, second, match }] : []
    }),
  )
}

function groupCases<T extends { booking: Booking }>(rows: T[]): T[][] {
  const groups: T[][] = []
  const groupOf = new Map<string, T[]>()
  for (const row of rows) {
    const keys = caseKeys(row.booking)
    const found = [...new Set(keys.map((key) => groupOf.get(key)).filter((group) => group !== undefined))]
    const group = found[0] ?? []
    if (!found.length) groups.push(group)
    for (const other of found.slice(1)) {
      group.push(...other.splice(0))
      for (const [key, value] of groupOf) if (value === other) groupOf.set(key, group)
    }
    group.push(row)
    for (const key of keys) groupOf.set(key, group)
  }
  return groups.filter((group) => group.length)
}

// The rows of one sheet grouped by patient, in sheet order.
export function caseGroups(bookings: Booking[]): Booking[][] {
  return groupCases(bookings.map((booking) => ({ booking }))).map((group) => group.map((row) => row.booking))
}

type Row = { booking: Booking; month: string }

// An exam counts in the month the patient came in, an operation in the month it was done. A case that never came in
// lives in its latest month. Each month credits whoever followed the patient up there.
function entries(rows: Row[]): { month: string; entry: CaseEntry }[] {
  const first = rows[0]?.booking
  const last = rows[rows.length - 1]
  if (!first || !last) return []
  const exam = rows.find((row) => row.booking.attendance === 'attended') ?? rows.find((row) => cameIn(row.booking))
  const operation = rows.find((row) => row.booking.outcome === 'done')
  const home = exam ?? last
  const operatedAtHome = operation?.month === home.month
  const result: { month: string; entry: CaseEntry }[] = [
    {
      month: home.month,
      entry: {
        ...home.booking,
        registeredBy: caseOwner(home.booking),
        source: first.source,
        attendance: exam ? 'attended' : home.booking.attendance,
        outcome: operatedAtHome ? 'done' : home.booking.outcome === 'done' ? 'unknown' : home.booking.outcome,
      },
    },
  ]
  if (operation && !operatedAtHome) {
    result.push({
      month: operation.month,
      entry: {
        ...operation.booking,
        registeredBy: caseOwner(operation.booking),
        source: first.source,
        attendance: 'attended',
        outcome: 'done',
        carriedOver: true,
      },
    })
  }
  return result
}

// Rows of the same patient, across months or inside one sheet, are one case.
export function mergeCases(sheets: MonthBookings[]): { month: string; bookings: CaseEntry[] }[] {
  const order = new Map(sheets.map((sheet, index) => [sheet.month, index]))
  const rows = sheets.flatMap((sheet) => sheet.bookings.map((booking) => ({ booking, month: sheet.month })))
  const placed = groupCases(rows).flatMap((group) => entries(group.sort((a, b) => (order.get(a.month) ?? 0) - (order.get(b.month) ?? 0))))
  return sheets.map((sheet) => ({ month: sheet.month, bookings: placed.filter((row) => row.month === sheet.month).map((row) => row.entry) }))
}

export type PatientMatch = { booking: Booking; month: string; by: 'phone' | 'name' }

// Newest sheet first: the phone decides, and a full name is only a hint when no phone matched.
export function findPatient(sheets: MonthBookings[], wanted: { phone: string; name: string }, except?: string): PatientMatch | null {
  const phones = phoneKeys(wanted.phone)
  const name = nameKey(wanted.name)
  const rows = [...sheets]
    .reverse()
    .flatMap((sheet) => [...sheet.bookings].reverse().map((booking) => ({ booking, month: sheet.month })))
    .filter((row) => row.booking.notionPageId !== except)
  const byPhone = phones.length ? rows.find((row) => phoneKeys(row.booking.phone).some((key) => phones.includes(key))) : undefined
  if (byPhone) return { ...byPhone, by: 'phone' }
  const byName = name.includes(' ') ? rows.find((row) => nameKey(row.booking.name) === name) : undefined
  return byName ? { ...byName, by: 'name' } : null
}
