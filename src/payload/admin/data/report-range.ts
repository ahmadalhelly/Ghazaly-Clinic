export const RANGES = [
  { months: 1, label: 'هذا الشهر' },
  { months: 3, label: '3 شهور' },
  { months: 6, label: '6 شهور' },
  { months: 12, label: 'سنة' },
] as const

export type RangeMonths = (typeof RANGES)[number]['months']

export function parseRange(raw: unknown): RangeMonths {
  return RANGES.find((range) => String(range.months) === raw)?.months ?? 3
}

export function shiftMonth(month: string, delta: number): string {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + delta
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
}

export function monthsEnding(last: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => shiftMonth(last, index - count + 1))
}

const monthName = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const shortName = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'short', timeZone: 'UTC' })

const middleOf = (month: string) => new Date(`${month}-15T00:00:00Z`)

export const monthLabel = (month: string) => monthName.format(middleOf(month))
export const shortMonthLabel = (month: string) => shortName.format(middleOf(month))

export function rangeLabel(months: string[]): string {
  const first = months[0]
  const last = months.at(-1)
  if (!first || !last) return ''
  return first === last ? monthLabel(first) : `${monthLabel(first)} – ${monthLabel(last)}`
}
