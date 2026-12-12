'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

import { formatTick, formatValue, niceScale, scaleWithSteps, type MetricFormat } from './format'

export type TrendMetric = { key: string; label: string; format: MetricFormat; values: (number | null)[] }

type Props = {
  months: string[]
  labels: { short: string; long: string }[]
  metrics: TrendMetric[]
  initial: [string, string]
  highlight?: string[]
}

const HEIGHT = 280
const TIP_EDGE = 6
const MONTH_LABEL_PX = 52
const PAD = { top: 26, bottom: 36, side: 54 }

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) => entry && setWidth(Math.max(260, Math.floor(entry.contentRect.width))))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return { ref, width }
}

// The newest month sits at the right edge, where the eye lands first in the Arabic layout.
function xOf(index: number, count: number, width: number): number {
  const span = width - PAD.side * 2
  return count < 2 ? width / 2 : PAD.side + (index / (count - 1)) * span
}

const bounds = (values: (number | null)[]) => {
  const known = values.filter((value): value is number => value !== null)
  return [Math.min(0, ...known), Math.max(0, ...known)] as const
}

function pathOf(points: ({ x: number; y: number } | null)[]): string[] {
  const segments: string[] = []
  let open = ''
  for (const point of points) {
    if (!point) {
      if (open) segments.push(open)
      open = ''
      continue
    }
    open += `${open ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`
  }
  if (open) segments.push(open)
  return segments
}

export function TrendChart({ months, labels, metrics, initial, highlight = [] }: Props) {
  const id = useId()
  const { ref, width } = useWidth<HTMLDivElement>()
  const [keys, setKeys] = useState<[string, string]>(initial)
  const [active, setActive] = useState<number | null>(null)
  const [pinned, setPinned] = useState(false)
  const tip = useRef<HTMLDivElement>(null)
  const [tipWidth, setTipWidth] = useState(0)
  const chosen = keys.map((key) => metrics.find((metric) => metric.key === key) ?? metrics[0]).filter((metric): metric is TrendMetric => Boolean(metric))

  useLayoutEffect(() => {
    if (active !== null && tip.current) setTipWidth(tip.current.offsetWidth)
  }, [active, keys, width])

  useEffect(() => {
    if (!pinned) return
    const away = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) {
        setPinned(false)
        setActive(null)
      }
    }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [pinned, ref])

  const nearest = (clientX: number) => {
    const box = ref.current?.getBoundingClientRect()
    if (!box) return null
    const x = clientX - box.left
    let best = 0
    for (let index = 1; index < months.length; index += 1) {
      if (Math.abs(xOf(index, months.length, width) - x) < Math.abs(xOf(best, months.length, width) - x)) best = index
    }
    return best
  }

  const [primary, secondary] = chosen
  const first = primary ? niceScale(...bounds(primary.values)) : { low: 0, high: 1, step: 1 }
  const steps = Math.max(1, Math.round((first.high - first.low) / first.step))
  const second = secondary ? scaleWithSteps(...bounds(secondary.values), steps) : first
  const scales = [first, second]
  const yOf = (value: number, slot: number) => {
    const { low, high } = scales[slot] ?? first
    return PAD.top + (1 - (value - low) / (high - low || 1)) * (HEIGHT - PAD.top - PAD.bottom)
  }
  const labelEvery = Math.max(1, Math.ceil(MONTH_LABEL_PX / ((width - PAD.side * 2) / Math.max(months.length - 1, 1))))
  const bandWidth = months.length > 1 ? (width - PAD.side * 2) / (months.length - 1) : 60

  return (
    <div className="gz-trend">
      <div className="gz-trend-pick">
        {(['قارن مؤشر', 'مع مؤشر'] as const).map((label, slot) => (
          <label key={label} className="gz-field" data-slot={slot + 1}>
            <span>{label}</span>
            <select
              id={`${id}-${slot}`}
              value={keys[slot]}
              onChange={(event) => setKeys((current) => (slot === 0 ? [event.target.value, current[1]] : [current[0], event.target.value]))}
            >
              {metrics.map((metric) => (
                <option key={metric.key} value={metric.key}>
                  {metric.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>

      <div
        ref={ref}
        className="gz-trend-plot"
        tabIndex={0}
        aria-label="اضغط على أي شهر أو حرّك الأسهم لعرض قيمه"
        onPointerMove={(event) => {
          if (event.pointerType === 'mouse' && !pinned) setActive(nearest(event.clientX))
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse' && !pinned) setActive(null)
        }}
        onPointerDown={(event) => {
          const index = nearest(event.clientX)
          if (index === null) return
          const same = pinned && index === active
          setPinned(!same)
          setActive(same ? null : index)
        }}
        onKeyDown={(event) => {
          const move = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
          if (move) setActive((current) => Math.min(months.length - 1, Math.max(0, (current ?? months.length - 1) + move)))
          if (event.key === 'Escape') setActive(null)
        }}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="img" aria-label={chosen.map((metric) => metric.label).join(' و ')}>
            {months.map((month, index) =>
              highlight.includes(month) ? (
                <rect
                  key={month}
                  className="gz-trend-band"
                  x={xOf(index, months.length, width) - bandWidth / 2}
                  y={PAD.top - 12}
                  width={bandWidth}
                  height={HEIGHT - PAD.top - PAD.bottom + 12}
                  rx={8}
                />
              ) : null,
            )}
            {Array.from({ length: steps + 1 }, (_, tick) => {
              const y = yOf(first.low + tick * first.step, 0)
              return (
                <g key={tick} className="gz-trend-grid">
                  <line x1={PAD.side} x2={width - PAD.side} y1={y} y2={y} />
                  {primary && (
                    <text data-slot="1" x={width - PAD.side + 8} y={y} dominantBaseline="middle">
                      {formatTick(first.low + tick * first.step, primary.format)}
                    </text>
                  )}
                  {secondary && (
                    <text data-slot="2" x={PAD.side - 8} y={y} dominantBaseline="middle" textAnchor="end">
                      {formatTick(second.low + tick * second.step, secondary.format)}
                    </text>
                  )}
                </g>
              )
            })}
            {months.map((month, index) =>
              index % labelEvery !== 0 && index !== months.length - 1 ? null : (
                <text key={month} className="gz-trend-month" x={xOf(index, months.length, width)} y={HEIGHT - 10} textAnchor="middle">
                  {labels[index]?.short}
                </text>
              ),
            )}
            {active !== null && (
              <line
                className="gz-trend-cross"
                x1={xOf(active, months.length, width)}
                x2={xOf(active, months.length, width)}
                y1={PAD.top - 8}
                y2={HEIGHT - PAD.bottom}
              />
            )}
            {chosen.map((metric, slot) => {
              const points = metric.values.map((value, index) => (value === null ? null : { x: xOf(index, months.length, width), y: yOf(value, slot), index }))
              const last = [...points].reverse().find(Boolean)
              return (
                <g key={`${slot}-${metric.key}`} className="gz-trend-series" data-slot={slot + 1}>
                  {pathOf(points).map((path) => (
                    <path key={path} className="gz-trend-line" d={path} />
                  ))}
                  {points.map((point) =>
                    point ? <circle key={point.index} className="gz-trend-dot" cx={point.x} cy={point.y} r={point.index === active ? 6 : 4} /> : null,
                  )}
                  {last && active === null && (
                    <text className="gz-trend-end" x={last.x - 8} y={last.y + (slot === 0 ? -12 : 20)} direction="ltr" textAnchor="end">
                      {formatValue(metric.values[last.index] ?? null, metric.format)}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        )}
        {active !== null && (
          <div
            ref={tip}
            className="gz-trend-tip"
            style={{ left: `${Math.min(Math.max(xOf(active, months.length, width) - tipWidth / 2, TIP_EDGE), width - tipWidth - TIP_EDGE)}px` }}
            role="status"
          >
            <small>{labels[active]?.long}</small>
            {chosen.map((metric, slot) => (
              <span key={`${slot}-${metric.key}`} data-slot={slot + 1}>
                <b className="gz-num">{formatValue(metric.values[active] ?? null, metric.format)}</b>
                {metric.label}
              </span>
            ))}
          </div>
        )}
      </div>

      <p className="gz-trend-legend">
        {chosen.map((metric, slot) => (
          <span key={`${slot}-${metric.key}`} data-slot={slot + 1}>
            {metric.label} <small>({slot === 0 ? 'الأرقام يمين' : 'الأرقام شمال'})</small>
          </span>
        ))}
      </p>

      <details className="gz-trend-table">
        <summary>عرض الأرقام كجدول</summary>
        <div className="gz-table-wrap">
          <table className="gz-table">
            <thead>
              <tr>
                <th scope="col">الشهر</th>
                {chosen.map((metric, slot) => (
                  <th key={`${slot}-${metric.key}`} scope="col">
                    {metric.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {months.map((month, row) => (
                <tr key={month}>
                  <th scope="row">{labels[row]?.long}</th>
                  {chosen.map((metric, slot) => (
                    <td key={`${slot}-${metric.key}`} className="gz-num">
                      {formatValue(metric.values[row] ?? null, metric.format)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  )
}
