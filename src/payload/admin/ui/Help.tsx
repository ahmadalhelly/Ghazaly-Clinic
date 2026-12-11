'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

const GAP = 8
const MARGIN = 12

// The note is drawn on top of the page, not inside the card, so nothing around it can cover or clip it.
function place(button: HTMLElement, note: HTMLElement): CSSProperties {
  const anchor = button.getBoundingClientRect()
  const { offsetWidth: width, offsetHeight: height } = note
  const rtl = getComputedStyle(button).direction === 'rtl'
  const preferred = rtl ? anchor.right - width + 8 : anchor.left - 8
  const left = Math.min(Math.max(preferred, MARGIN), window.innerWidth - width - MARGIN)
  const below = anchor.bottom + GAP
  const top = below + height > window.innerHeight - MARGIN && anchor.top - GAP - height > MARGIN ? anchor.top - GAP - height : below
  return { left, top }
}

// A small "?" beside a title that opens a short explanation, so pages stay free of running notes.
export function Help({ children, label = 'شرح' }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false)
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' })
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const note = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    if (!open) return
    const update = () => button.current && note.current && setStyle(place(button.current, note.current))
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (!button.current?.contains(target) && !note.current?.contains(target)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <span className="gz-help">
      <button
        ref={button}
        type="button"
        className="gz-help__btn"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          setStyle({ visibility: 'hidden' })
          setOpen(!open)
        }}
      >
        ?
      </button>
      {open &&
        createPortal(
          <span id={id} ref={note} role="note" className="gz-help__pop" style={style}>
            {children}
          </span>,
          document.body,
        )}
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
