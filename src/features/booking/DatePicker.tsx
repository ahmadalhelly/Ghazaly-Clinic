'use client'

import { useId, useState } from 'react'

import type { OpenDate } from '@/domain/branch'

import styles from './Booking.module.css'

type Props = { dates: OpenDate[]; hours: string; value: string | undefined; onChange: (iso: string | undefined) => void }

// The soonest slot is preselected; other days stay folded away unless the visitor asks for them.
export function DatePicker({ dates, hours, value, onChange }: Props) {
  const id = useId()
  const [showOthers, setShowOthers] = useState(false)
  const [soonest, ...others] = dates

  const toggleOthers = () => {
    if (showOthers) onChange(undefined)
    setShowOthers(!showOthers)
  }

  if (!soonest) {
    return (
      <div className={styles.field}>
        <span className={styles.label}>الموعد</span>
        <p className={styles.hint}>مفيش مواعيد متاحة في الفرع ده الأيام الجاية. اختار فرع تاني أو كلمنا على واتساب.</p>
      </div>
    )
  }

  return (
    <div className={styles.field}>
      <span className={styles.label} id={`${id}-label`}>
        الموعد
      </span>
      <button
        type="button"
        className={styles.soonest}
        aria-pressed={value === soonest.iso}
        onClick={() => {
          setShowOthers(false)
          onChange(undefined)
        }}
      >
        <span>
          <small>أقرب موعد متاح</small>
          <b>{soonest.label}</b>
          <small>{hours}</small>
        </span>
        <span className={styles.soonestTag}>الأقرب</span>
      </button>
      {others.length > 0 && (
        <button type="button" className={styles.otherLink} aria-expanded={showOthers} aria-controls={`${id}-dates`} onClick={toggleOthers}>
          {showOthers ? 'خليني على أقرب موعد' : 'اختار موعد تاني'}
        </button>
      )}
      <div className={styles.dates} id={`${id}-dates`} role="group" aria-labelledby={`${id}-label`} hidden={!showOthers}>
        {others.map((date) => (
          <button
            key={date.iso}
            type="button"
            className={styles.date}
            aria-pressed={value === date.iso}
            aria-label={date.label}
            onClick={() => onChange(date.iso)}
          >
            <b>{date.weekday}</b>
            <small>{date.dayMonth}</small>
          </button>
        ))}
      </div>
    </div>
  )
}
