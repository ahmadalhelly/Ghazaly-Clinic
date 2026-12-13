'use client'

import { useEffect, useRef } from 'react'

import { monthLabel, periodQuery, shiftMonth, SPANS, type Period } from '../data/report-range'

type Props = { period: Period; current: string; months: string[]; onChange: (period: Period) => void }

export function PeriodBar({ period, current, months, onChange }: Props) {
  const previous = shiftMonth(current, -1)
  const newestFirst = [...months].reverse()
  const isLast = period.kind === 'month' && period.month === previous

  // The address names a period only once someone picks one, so a reload of a fresh page keeps the saved default.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    window.history.replaceState(window.history.state, '', periodQuery(period))
  }, [period])

  const monthSelect = (label: string, value: string, set: (month: string) => void) => (
    <label className="gz-field gz-period__month">
      <span>{label}</span>
      <select value={value} onChange={(event) => set(event.target.value)}>
        {newestFirst.map((month) => (
          <option key={month} value={month}>
            {monthLabel(month)}
          </option>
        ))}
      </select>
    </label>
  )

  return (
    <div className="gz-period">
      <div className="gz-chips" role="group" aria-label="المدة">
        {SPANS.slice(0, 1).map((span) => (
          <button
            key={span.count}
            type="button"
            className="gz-chip"
            aria-pressed={period.kind === 'span' && period.count === 1}
            onClick={() => onChange({ kind: 'span', count: 1 })}
          >
            {span.label}
          </button>
        ))}
        <button type="button" className="gz-chip" aria-pressed={isLast} onClick={() => onChange({ kind: 'month', month: previous })}>
          الشهر اللي فات
        </button>
        {SPANS.slice(1).map((span) => (
          <button
            key={span.count}
            type="button"
            className="gz-chip"
            aria-pressed={period.kind === 'span' && period.count === span.count}
            onClick={() => onChange({ kind: 'span', count: span.count })}
          >
            {span.label}
          </button>
        ))}
        <button
          type="button"
          className="gz-chip"
          aria-pressed={period.kind === 'month' && !isLast}
          onClick={() => onChange({ kind: 'month', month: period.kind === 'span' ? current : period.month })}
        >
          شهر معيّن
        </button>
        <button
          type="button"
          className="gz-chip"
          aria-pressed={period.kind === 'compare'}
          onClick={() =>
            onChange({
              kind: 'compare',
              month: period.kind === 'span' ? current : period.month,
              against: shiftMonth(period.kind === 'span' ? current : period.month, -1),
            })
          }
        >
          قارن شهرين
        </button>
      </div>
      {period.kind === 'month' && !isLast && monthSelect('الشهر', period.month, (month) => onChange({ kind: 'month', month }))}
      {period.kind === 'compare' && (
        <div className="gz-period__compare">
          {monthSelect('الشهر', period.month, (month) => onChange({ ...period, month }))}
          {monthSelect('مقابل', period.against, (against) => onChange({ ...period, against }))}
        </div>
      )}
    </div>
  )
}
