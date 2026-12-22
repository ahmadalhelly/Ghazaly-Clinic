'use client'

import { useState } from 'react'

import { addDays, toCairoDate } from '@/lib/dates'
import { DAY_TIMES } from '@/domain/publish-time'

import { Icon } from '../shell/Icon'
import { Select } from '../ui/Select'
import { DateField } from './DateField'

const MODES = [
  { value: 'now', label: 'دلوقتي' },
  { value: 'later', label: 'في ميعاد' },
] as const

type Mode = (typeof MODES)[number]['value']

export function ReelPublish() {
  const [mode, setMode] = useState<Mode>('now')
  const today = toCairoDate(new Date())
  return (
    <>
      <fieldset className="gz-bulk-bar__place">
        <legend>ينزل</legend>
        {MODES.map(({ value, label }) => (
          <label key={value} className="gz-chip">
            <input type="radio" name="timing" value={value} checked={mode === value} onChange={() => setMode(value)} />
            {label}
          </label>
        ))}
      </fieldset>
      {mode === 'later' && (
        <div className="gz-bulk-bar__when">
          <DateField name="day" aria-label="يوم النزول" defaultValue={addDays(today, 1)} min={today} required />
          <Select name="time" title="ساعة النزول" aria-label="ساعة النزول" defaultValue="20:00" options={DAY_TIMES} />
        </div>
      )}
      <button type="submit" name="intent" value="publish" className="gz-btn gz-btn--book gz-btn--sm">
        <Icon name={mode === 'later' ? 'calendar' : 'check'} />
        {mode === 'later' ? 'انشره في الميعاد' : 'انشر المختار'}
      </button>
    </>
  )
}
