'use client'

import { useState, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type' | 'children'> & { confirmLabel: string; children: ReactNode }

// Asks for a second press instead of a browser dialog before an action that can't be undone.
export function ConfirmButton({ confirmLabel, children, onClick, ...rest }: Props) {
  const [armed, setArmed] = useState(false)
  const press = (event: MouseEvent<HTMLButtonElement>) => {
    if (!armed) {
      event.preventDefault()
      setArmed(true)
      return
    }
    onClick?.(event)
  }
  return (
    <button type="submit" {...rest} data-armed={armed || undefined} onClick={press} onBlur={() => setArmed(false)}>
      {armed ? confirmLabel : children}
    </button>
  )
}
