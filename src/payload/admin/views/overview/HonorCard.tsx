'use client'

import { useEffect, useState, type ReactNode } from 'react'

import { Icon } from '../../shell/Icon'
import { Card } from '../../ui/Card'

const CLOSED_ON = 'gz-honor-closed'

function closedDay(): string | null {
  try {
    return window.localStorage.getItem(CLOSED_ON)
  } catch {
    return null
  }
}

function rememberClosed(day: string) {
  try {
    window.localStorage.setItem(CLOSED_ON, day)
  } catch {
    return
  }
}

// Closed for the rest of the day only, so tomorrow's standings still get seen.
export function HonorCard({ day, meta, children }: { day: string; meta: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)

  useEffect(() => {
    if (closedDay() === day) setOpen(false)
  }, [day])

  const close = () => {
    setOpen(false)
    rememberClosed(day)
  }

  if (!open) return null
  return (
    <Card
      title="لوحة الشرف"
      meta={meta}
      span={12}
      action={
        <button type="button" className="gz-icon-btn gz-icon-btn--sm" aria-label="اقفل لوحة الشرف" onClick={close}>
          <Icon name="x" />
        </button>
      }
    >
      {children}
    </Card>
  )
}
