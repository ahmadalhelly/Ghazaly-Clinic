'use client'

import { useState, useTransition } from 'react'

import type { Weekday } from '@/domain/branch'

import { saveSchedule } from '../actions/schedule'

type Props = {
  pageId: string
  title: string
  kind: string
  online: boolean
  days: Weekday[]
  hours: string
  weekdays: { id: Weekday; label: string }[]
  fee: string | null
}

export function ScheduleCard({ pageId, title, kind, online, days, hours, weekdays, fee }: Props) {
  const [active, setActive] = useState(new Set(days))
  const [time, setTime] = useState(hours)
  const [pending, startTransition] = useTransition()
  const dirty = time !== hours || active.size !== days.length || days.some((day) => !active.has(day))

  const toggle = (day: Weekday) =>
    setActive((current) => {
      const next = new Set(current)
      if (next.has(day)) next.delete(day)
      else next.add(day)
      return next
    })

  const save = () => {
    const data = new FormData()
    data.set('pageId', pageId)
    data.set('hours', time)
    for (const day of active) data.append('days', day)
    startTransition(() => saveSchedule(data))
  }

  return (
    <section className="gz-card">
      <header className="gz-card-head">
        <div>
          <h2>{title}</h2>
          <p>{fee ? `الكشف ${fee}` : 'سعر الكشف من جدول الأسعار في نوشن'}</p>
        </div>
        <span className="gz-pill" data-tone={online ? 'info' : 'gold'}>
          {kind}
        </span>
      </header>
      {weekdays.map((day) => {
        const on = active.has(day.id)
        return (
          <div key={day.id} className="gz-day-row">
            <span>{day.label}</span>
            <span className="gz-hrs gz-num" data-off={!on || undefined}>
              {on ? time || '—' : 'مفيش'}
            </span>
            <button
              type="button"
              role="switch"
              className="gz-switch"
              aria-checked={on}
              aria-label={`${title} · ${day.label}`}
              onClick={() => toggle(day.id)}
            />
          </div>
        )
      })}
      <div className="gz-fields">
        <label className="gz-field">
          <span>التوقيت</span>
          <input value={time} onChange={(event) => setTime(event.target.value)} minLength={3} maxLength={80} />
        </label>
      </div>
      {dirty && (
        <div className="gz-card-foot">
          <button type="button" className="gz-btn gz-btn--book gz-btn--sm" onClick={save} disabled={pending || time.trim().length < 3}>
            {pending ? 'بيتحفظ…' : 'احفظ في نوشن'}
          </button>
          <button
            type="button"
            className="gz-btn gz-btn--ghost gz-btn--sm"
            onClick={() => {
              setActive(new Set(days))
              setTime(hours)
            }}
          >
            تراجع
          </button>
        </div>
      )}
    </section>
  )
}
