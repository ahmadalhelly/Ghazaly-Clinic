'use client'

import { useState } from 'react'

import { addDays, toCairoDate, weekdayOf } from '@/lib/dates'

import { Icon } from '../shell/Icon'

const HEAD = ['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة']
const COLUMN = { sat: 0, sun: 1, mon: 2, tue: 3, wed: 4, thu: 5, fri: 6 } as const

const monthName = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const dayName = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const atNoon = (date: string) => new Date(`${date}T12:00:00Z`)
const DAY = /^\d{4}-\d{2}-\d{2}$/

function shiftMonth(month: string, by: number): string {
  const date = atNoon(`${month}-01`)
  date.setUTCMonth(date.getUTCMonth() + by)
  return date.toISOString().slice(0, 7)
}

function monthDays(month: string): string[] {
  const days: string[] = []
  for (let day = `${month}-01`; day.startsWith(month); day = addDays(day, 1)) days.push(day)
  return days
}

type Props = {
  label?: string
  name?: string
  value?: string
  defaultValue?: string
  onChange?: (day: string) => void
  min?: string
  max?: string
  required?: boolean
  placeholder?: string
  'aria-label'?: string
  className?: string
}

// The dashboard's date box: the same glass month grid as the manual booking's day picker, in place of the phone's own
// date dialog. A hidden input carries the day (YYYY-MM-DD) for forms; `onChange` serves boxes the page controls itself.
export function DateField({ label, name, value, defaultValue, onChange, min, max, required, placeholder = 'اختار يوم', className, ...aria }: Props) {
  const [own, setOwn] = useState(defaultValue ?? '')
  const current = value ?? own
  const shown = DAY.test(current) ? current : ''
  const [month, setMonth] = useState((shown || min || toCairoDate(new Date())).slice(0, 7))
  const [expanded, setExpanded] = useState(false)
  const today = toCairoDate(new Date())
  const days = monthDays(month)
  const lead = COLUMN[weekdayOf(days[0] ?? `${month}-01`)]
  const allowed = (day: string) => (!min || day >= min) && (!max || day <= max)

  const pick = (day: string) => {
    setOwn(day)
    setExpanded(false)
    if (day !== current) onChange?.(day)
  }

  const toggle = () => {
    if (!expanded) setMonth((shown || (min && today < min ? min : today)).slice(0, 7))
    setExpanded((now) => !now)
  }

  const box = (
    <>
      {name && <input type="hidden" name={name} value={shown} required={required} />}
      <button type="button" className="gz-input gz-daypick__value" aria-expanded={expanded} aria-label={aria['aria-label'] ?? label} onClick={toggle}>
        <span data-empty={!shown || undefined}>{shown ? dayName.format(atNoon(shown)) : placeholder}</span>
        <Icon name="calendar" />
      </button>
      {expanded && (
        <div className="gz-daypick" role="group" aria-label={label ?? aria['aria-label'] ?? 'اختيار اليوم'}>
          <div className="gz-daypick__nav">
            <button
              type="button"
              className="gz-icon-btn"
              aria-label="الشهر السابق"
              disabled={Boolean(min) && month <= (min ?? '').slice(0, 7)}
              onClick={() => setMonth(shiftMonth(month, -1))}
            >
              <Icon name="back" />
            </button>
            <b>{monthName.format(atNoon(`${month}-01`))}</b>
            <button
              type="button"
              className="gz-icon-btn"
              aria-label="الشهر التالي"
              disabled={Boolean(max) && month >= (max ?? '').slice(0, 7)}
              onClick={() => setMonth(shiftMonth(month, 1))}
            >
              <Icon name="arrow" />
            </button>
          </div>
          <div className="gz-daypick__grid">
            {HEAD.map((head) => (
              <small key={head}>{head}</small>
            ))}
            {days.map((day, index) => (
              <button
                key={day}
                type="button"
                className="gz-num"
                style={index === 0 ? { gridColumnStart: lead + 1 } : undefined}
                disabled={!allowed(day)}
                aria-pressed={day === shown}
                data-today={day === today || undefined}
                aria-label={dayName.format(atNoon(day))}
                onClick={() => pick(day)}
              >
                {Number(day.slice(8))}
              </button>
            ))}
          </div>
          <div className="gz-daypick__foot">
            {allowed(today) && (
              <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={() => pick(today)}>
                النهارده
              </button>
            )}
            {!required && shown && (
              <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={() => pick('')}>
                مسح
              </button>
            )}
          </div>
        </div>
      )}
    </>
  )

  return label ? (
    <div className={['gz-field', className].filter(Boolean).join(' ')}>
      <span>{label}</span>
      {box}
    </div>
  ) : (
    <div className={['gz-datefield', className].filter(Boolean).join(' ')}>{box}</div>
  )
}
