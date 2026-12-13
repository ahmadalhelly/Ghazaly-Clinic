'use client'

import { useState } from 'react'

import { addDays, weekdayOf } from '@/lib/dates'

import { Icon } from '../shell/Icon'

const HEAD = ['سبت', 'أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة']
const COLUMN = { sat: 0, sun: 1, mon: 2, tue: 3, wed: 4, thu: 5, fri: 6 } as const

const monthName = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const dayName = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const atNoon = (date: string) => new Date(`${date}T12:00:00Z`)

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
  name: string
  open: string[]
  closed: Record<string, string>
  first: string
  last: string
}

export function DayPicker({ name, open, closed, first, last }: Props) {
  const [value, setValue] = useState(open[0] ?? '')
  const [month, setMonth] = useState((open[0] ?? first).slice(0, 7))
  const [expanded, setExpanded] = useState(false)
  const allowed = new Set(open)
  const days = monthDays(month)
  const lead = COLUMN[weekdayOf(days[0] ?? `${month}-01`)]

  const pick = (day: string) => {
    setValue(day)
    setExpanded(false)
  }

  return (
    <div className="gz-field">
      <span>اليوم</span>
      <input type="hidden" name={name} value={value} />
      <button type="button" className="gz-input gz-daypick__value" aria-expanded={expanded} onClick={() => setExpanded((now) => !now)}>
        {value ? dayName.format(atNoon(value)) : 'لا توجد أيام متاحة'}
        <Icon name="calendar" />
      </button>
      {expanded && (
        <div className="gz-daypick" role="group" aria-label="اختيار اليوم">
          <div className="gz-daypick__nav">
            <button
              type="button"
              className="gz-icon-btn"
              aria-label="الشهر السابق"
              disabled={month <= first.slice(0, 7)}
              onClick={() => setMonth(shiftMonth(month, -1))}
            >
              <Icon name="back" />
            </button>
            <b>{monthName.format(atNoon(`${month}-01`))}</b>
            <button
              type="button"
              className="gz-icon-btn"
              aria-label="الشهر التالي"
              disabled={month >= last.slice(0, 7)}
              onClick={() => setMonth(shiftMonth(month, 1))}
            >
              <Icon name="arrow" />
            </button>
          </div>
          <div className="gz-daypick__grid">
            {HEAD.map((head) => (
              <small key={head}>{head}</small>
            ))}
            {days.map((day, index) => {
              const reason = closed[day]
              return (
                <button
                  key={day}
                  type="button"
                  className="gz-num"
                  style={index === 0 ? { gridColumnStart: lead + 1 } : undefined}
                  disabled={!allowed.has(day)}
                  aria-pressed={day === value}
                  data-closed={reason !== undefined || undefined}
                  title={reason !== undefined ? reason || 'إجازة' : undefined}
                  aria-label={dayName.format(atNoon(day))}
                  onClick={() => pick(day)}
                >
                  {Number(day.slice(8))}
                </button>
              )
            })}
          </div>
          {Object.keys(closed).some((day) => day.startsWith(month)) && (
            <p className="gz-daypick__key">
              <i data-closed /> إجازة
            </p>
          )}
        </div>
      )}
    </div>
  )
}
