export type MetricFormat = 'count' | 'percent' | 'egp'

const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export function formatValue(value: number | null, format: MetricFormat): string {
  if (value === null) return '—'
  if (format === 'percent') return `${whole.format(value)}%`
  if (format === 'egp') return `${whole.format(value)} ج.م`
  return whole.format(value)
}

export function formatTick(value: number, format: MetricFormat): string {
  if (format === 'percent') return `${whole.format(value)}%`
  return Math.abs(value) >= 10_000 ? compact.format(value) : whole.format(value)
}

// Round axis steps (1, 2, 2.5, 5 × 10ⁿ, never below 1) so gridlines land on whole numbers people read at a glance.
export function niceScale(min: number, max: number, ticks = 4): { low: number; high: number; step: number } {
  const span = max - min || Math.abs(max) || ticks
  const raw = Math.max(span / ticks, 1)
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 2, 2.5, 5, 10].find((factor) => factor * power >= raw) ?? 10) * power
  const low = Math.floor(min / step) * step
  const high = Math.ceil(max / step) * step
  return { low, high: high > low ? high : low + step * ticks, step }
}

// Two series on one plot share the gridlines, so the second scale is stretched to the first one's step count.
export function scaleWithSteps(min: number, max: number, steps: number): { low: number; high: number; step: number } {
  let { low, step } = niceScale(min, max, steps)
  while (low + step * steps < max) {
    const power = 10 ** Math.floor(Math.log10(step))
    step = ([1, 2, 2.5, 5, 10].find((factor) => factor * power > step) ?? 10) * power
    low = Math.floor(min / step) * step
  }
  return { low, high: low + step * steps, step }
}
