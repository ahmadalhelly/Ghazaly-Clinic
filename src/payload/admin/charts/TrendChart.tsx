'use client'

import { useEffect, useId, useRef, useState } from 'react'

import { formatTick, formatValue, niceScale, type MetricFormat } from './format'

export type TrendMetric = { key: string; label: string; format: MetricFormat; values: (number | null)[] }

type Props = { months: string[]; metrics: TrendMetric[]; initial: [string, string] }

const PANEL_HEIGHT = 168
const TIP_HALF = 90
const MONTH_LABEL_PX = 48
const PAD = { top: 18, bottom: 26, start: 14, end: 52 }

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) => entry && setWidth(Math.max(240, Math.floor(entry.contentRect.width))))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return { ref, width }
}

// Months run right to left with the page, so the oldest point sits at the right edge.
function xOf(index: number, count: number, width: number): number {
  const span = width - PAD.start - PAD.end
  return count < 2 ? PAD.start + span / 2 : width - PAD.end - (index / (count - 1)) * span
}

function Panel({ metric, slot, months, width, hover }: { metric: TrendMetric; slot: 1 | 2; months: string[]; width: number; hover: number | null }) {
  const known = metric.values.filter((value): value is number => value !== null)
  const { low, high, step } = niceScale(Math.min(0, ...known), Math.max(0, ...known))
  const y = (value: number) => PAD.top + (1 - (value - low) / (high - low)) * (PANEL_HEIGHT - PAD.top - PAD.bottom)
  const ticks = Array.from({ length: Math.round((high - low) / step) + 1 }, (_, index) => low + index * step)
  const points = metric.values.map((value, index) => (value === null ? null : { x: xOf(index, months.length, width), y: y(value), index }))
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
  const last = [...points].reverse().find(Boolean)
  const labelEvery = Math.max(1, Math.ceil(MONTH_LABEL_PX / ((width - PAD.start - PAD.end) / Math.max(months.length - 1, 1))))

  return (
    <figure className="gz-trend-panel" data-slot={slot}>
      <figcaption>
        <i aria-hidden="true" />
        {metric.label}
      </figcaption>
      <svg width={width} height={PANEL_HEIGHT} role="img" aria-label={metric.label}>
        {ticks.map((tick) => (
          <g key={tick} className="gz-trend-grid">
            <line x1={PAD.start} x2={width - PAD.end} y1={y(tick)} y2={y(tick)} />
            <text x={width - PAD.end + 8} y={y(tick)} dominantBaseline="middle">
              {formatTick(tick, metric.format)}
            </text>
          </g>
        ))}
        {months.map((month, index) =>
          index % labelEvery !== 0 && index !== months.length - 1 ? null : (
            <text key={month} className="gz-trend-month" x={xOf(index, months.length, width)} y={PANEL_HEIGHT - 6} textAnchor="middle">
              {month}
            </text>
          ),
        )}
        {hover !== null && (
          <line
            className="gz-trend-cross"
            x1={xOf(hover, months.length, width)}
            x2={xOf(hover, months.length, width)}
            y1={PAD.top - 6}
            y2={PANEL_HEIGHT - PAD.bottom}
          />
        )}
        {segments.map((path) => (
          <path key={path} className="gz-trend-line" d={path} />
        ))}
        {points.map((point) =>
          point ? <circle key={point.index} className="gz-trend-dot" cx={point.x} cy={point.y} r={point.index === hover ? 5.5 : 4} /> : null,
        )}
        {last && hover === null && (
          <text className="gz-trend-end" x={last.x} y={last.y - 12} textAnchor="middle">
            {formatValue(metric.values[last.index] ?? null, metric.format)}
          </text>
        )}
      </svg>
    </figure>
  )
}

export function TrendChart({ months, metrics, initial }: Props) {
  const id = useId()
  const { ref, width } = useWidth<HTMLDivElement>()
  const [first, setFirst] = useState(initial[0])
  const [second, setSecond] = useState(initial[1])
  const [hover, setHover] = useState<number | null>(null)
  const chosen = [metrics.find((metric) => metric.key === first), metrics.find((metric) => metric.key === second)].filter(
    (metric): metric is TrendMetric => Boolean(metric),
  )

  const pick = (clientX: number) => {
    const box = ref.current?.getBoundingClientRect()
    if (!box || months.length === 0) return
    const x = clientX - box.left
    let nearest = 0
    for (let index = 1; index < months.length; index += 1) {
      if (Math.abs(xOf(index, months.length, width) - x) < Math.abs(xOf(nearest, months.length, width) - x)) nearest = index
    }
    setHover(nearest)
  }

  const step = (delta: number) => setHover((current) => Math.min(months.length - 1, Math.max(0, (current ?? months.length - 1) + delta)))

  return (
    <div className="gz-trend">
      <div className="gz-trend-pick">
        {(
          [
            [first, setFirst, 'العنصر الأول'],
            [second, setSecond, 'العنصر الثاني'],
          ] as const
        ).map(([value, set, label], index) => (
          <label key={label} className="gz-field" data-slot={index + 1}>
            <span>{label}</span>
            <select value={value} onChange={(event) => set(event.target.value)} id={`${id}-${index}`}>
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
        aria-label="حرّك الأسهم لعرض قيم كل شهر"
        onPointerMove={(event) => pick(event.clientX)}
        onPointerLeave={() => setHover(null)}
        onBlur={() => setHover(null)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') step(1)
          if (event.key === 'ArrowRight') step(-1)
        }}
      >
        {width > 0 &&
          chosen.map((metric, index) => (
            <Panel key={`${index}-${metric.key}`} metric={metric} slot={index === 0 ? 1 : 2} months={months} width={width} hover={hover} />
          ))}
        {hover !== null && (
          <div
            className="gz-trend-tip"
            style={{ insetInlineStart: `${Math.min(Math.max(width - xOf(hover, months.length, width), TIP_HALF), width - TIP_HALF)}px` }}
            role="status"
          >
            <small>{months[hover]}</small>
            {chosen.map((metric, index) => (
              <span key={`${index}-${metric.key}`} data-slot={index + 1}>
                <b className="gz-num">{formatValue(metric.values[hover] ?? null, metric.format)}</b>
                {metric.label}
              </span>
            ))}
          </div>
        )}
      </div>

      <details className="gz-trend-table">
        <summary>عرض الأرقام كجدول</summary>
        <div className="gz-table-wrap">
          <table className="gz-table">
            <thead>
              <tr>
                <th scope="col">الشهر</th>
                {chosen.map((metric, index) => (
                  <th key={`${index}-${metric.key}`} scope="col">
                    {metric.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {months.map((month, row) => (
                <tr key={month}>
                  <th scope="row">{month}</th>
                  {chosen.map((metric, index) => (
                    <td key={`${index}-${metric.key}`} className="gz-num">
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
