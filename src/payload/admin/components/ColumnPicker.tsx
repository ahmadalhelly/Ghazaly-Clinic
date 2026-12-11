'use client'

import { useEffect, useRef } from 'react'

import { saveBookingColumns } from '../actions/bookings'
import { BOOKING_COLUMNS, type BookingColumn } from '../booking-columns'
import { Icon } from '../shell/Icon'

export function ColumnPicker({ shown }: { shown: BookingColumn[] }) {
  const root = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const close = () => root.current?.removeAttribute('open')
    const onPointer = (event: PointerEvent) => {
      if (root.current?.open && !root.current.contains(event.target as Node)) close()
    }
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close()
    window.addEventListener('pointerdown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <details className="gz-columns" ref={root}>
      <summary className="gz-btn gz-btn--ghost">
        <Icon name="grid" />
        الأعمدة
      </summary>
      <form action={saveBookingColumns} className="gz-columns__menu" onSubmit={() => root.current?.removeAttribute('open')}>
        {BOOKING_COLUMNS.map((column) => (
          <label key={column.key} className="gz-columns__item">
            <input type="checkbox" className="gz-check" name="column" value={column.key} defaultChecked={shown.includes(column.key)} />
            {column.label}
          </label>
        ))}
        <div className="gz-actions">
          <button type="submit" className="gz-btn gz-btn--book gz-btn--sm">
            عرض
          </button>
          <button type="submit" name="restore" value="on" className="gz-btn gz-btn--ghost gz-btn--sm">
            الافتراضي
          </button>
        </div>
      </form>
    </details>
  )
}
