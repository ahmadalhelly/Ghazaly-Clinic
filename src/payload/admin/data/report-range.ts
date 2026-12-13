export const WINDOW_MONTHS = 13

export type Period = { kind: 'span'; count: 1 | 3 | 6 | 12 } | { kind: 'month'; month: string } | { kind: 'compare'; month: string; against: string }

export const SPANS = [
  { count: 1, label: 'هذا الشهر' },
  { count: 3, label: '3 شهور' },
  { count: 6, label: '6 شهور' },
  { count: 12, label: 'سنة' },
] as const

// What a report opens on when its address names no period. The owner picks it from the reports page.
export const DEFAULT_PERIODS = [
  { value: '1', label: 'هذا الشهر' },
  { value: 'last', label: 'الشهر اللي فات' },
  { value: '3', label: '3 شهور' },
  { value: '6', label: '6 شهور' },
  { value: '12', label: 'سنة' },
] as const

export type DefaultPeriod = (typeof DEFAULT_PERIODS)[number]['value']

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

export function shiftMonth(month: string, delta: number): string {
  const index = Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + delta
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
}

export function monthsEnding(last: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => shiftMonth(last, index - count + 1))
}

const inWindow = (value: unknown, window: readonly string[]): value is string =>
  typeof value === 'string' && MONTH.test(value) && window.includes(value)

// `window` ends with the current month.
export function defaultPeriod(choice: string | null | undefined, window: readonly string[]): Period {
  const current = window.at(-1)
  if (choice === 'last' && current) return { kind: 'month', month: shiftMonth(current, -1) }
  const span = SPANS.find((item) => String(item.count) === choice)
  return { kind: 'span', count: span?.count ?? 1 }
}

export function parsePeriod(params: Record<string, string | string[] | undefined>, window: readonly string[], fallback?: string | null): Period {
  const { period, month, against } = params
  if (inWindow(month, window)) return inWindow(against, window) && against !== month ? { kind: 'compare', month, against } : { kind: 'month', month }
  const span = SPANS.find((item) => String(item.count) === period)
  return span ? { kind: 'span', count: span.count } : defaultPeriod(fallback, window)
}

export function periodQuery(period: Period): string {
  if (period.kind === 'span') return `?period=${period.count}`
  if (period.kind === 'month') return `?month=${period.month}`
  return `?month=${period.month}&against=${period.against}`
}

export function selectedMonths(period: Period, current: string): string[] {
  return period.kind === 'span' ? monthsEnding(current, period.count) : [period.month]
}

// A single month still gets a readable trend: the half year leading up to it.
export function chartMonths(period: Period, current: string): string[] {
  if (period.kind === 'span' && period.count >= 3) return monthsEnding(current, period.count)
  const months = period.kind === 'compare' ? [period.month, period.against].sort() : selectedMonths(period, current)
  const last = months.at(-1) ?? current
  const first = months[0] ?? last
  const span = Math.max(6, (Number(last.slice(0, 4)) - Number(first.slice(0, 4))) * 12 + Number(last.slice(5, 7)) - Number(first.slice(5, 7)) + 1)
  return monthsEnding(last, span)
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

export function periodLabel(period: Period, current: string): string {
  if (period.kind === 'compare') return `${monthLabel(period.month)} مقابل ${monthLabel(period.against)}`
  return rangeLabel(selectedMonths(period, current))
}

// Percent change of `value` against `base`, as the KPI delta line shows it.
export function change(
  value: number | null,
  base: number | null,
  against: string,
  rising: 'good' | 'bad' = 'good',
): { text: string; tone?: 'up' | 'down' } | undefined {
  if (value === null || base === null) return undefined
  if (base === 0)
    return value === 0
      ? { text: `زي ${shortMonthLabel(against)}` }
      : { text: `جديد عن ${shortMonthLabel(against)}`, tone: rising === 'good' ? 'up' : 'down' }
  const share = Math.round(((value - base) / Math.abs(base)) * 100)
  const better = rising === 'good' ? share > 0 : share < 0
  return { text: `${share > 0 ? '+' : ''}${share}% عن ${shortMonthLabel(against)}`, tone: share === 0 ? undefined : better ? 'up' : 'down' }
}

// Share of a target reached; "up" when the goal is met so the delta reads green.
export function againstTarget(actual: number | null, target: number | null | undefined): { text: string; tone?: 'up' | 'down' } | undefined {
  if (actual === null || !target) return undefined
  const share = Math.round((actual / target) * 100)
  return { text: `${share}% من الهدف`, tone: share >= 100 ? 'up' : 'down' }
}

// The month a single-month view is measured against: the one before it, or the one picked to compare.
export function baseMonth(period: Period, window: readonly string[]): string | null {
  if (period.kind === 'compare') return period.against
  if (period.kind === 'month') {
    const before = shiftMonth(period.month, -1)
    return window.includes(before) ? before : null
  }
  return null
}
