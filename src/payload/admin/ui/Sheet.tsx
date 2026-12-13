'use client'

import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

// The layer goes straight on the page's body: a card's blur makes it the frame of anything fixed inside it,
// so a sheet opened from a card would otherwise be cut to that card and leave the rest of the page uncovered.
const subscribe = () => () => {}

export function SheetLayer({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  // The page's body exists only in the browser; a sheet that starts open waits for it rather than breaking the server render.
  const inBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  if (!inBrowser) return null
  return createPortal(
    <div className="gz-sheet-wrap" onClick={(event) => event.target === event.currentTarget && onClose()}>
      {children}
    </div>,
    document.body,
  )
}
