'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

// A small "?" beside a title that opens a short explanation, so pages stay free of running notes.
export function Help({ children, label = 'شرح' }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const root = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <span className="gz-help" ref={root}>
      <button
        type="button"
        className="gz-help__btn"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          setOpen(!open)
        }}
      >
        ?
      </button>
      <span id={id} role="note" className="gz-help__pop" hidden={!open}>
        {children}
      </span>
    </span>
  )
}

export function Titled({ children, help }: { children: ReactNode; help?: ReactNode }) {
  return (
    <span className="gz-titled">
      {children}
      {help && <Help>{help}</Help>}
    </span>
  )
}
