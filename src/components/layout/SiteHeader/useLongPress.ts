import { useRef, type MouseEvent } from 'react'

const HOLD_MS = 900

// Fires once after a steady hold; the click that ends the hold is swallowed so the link does not also navigate.
export function useLongPress(onHold: () => void) {
  const timer = useRef<number | undefined>(undefined)
  const held = useRef(false)

  const cancel = () => window.clearTimeout(timer.current)

  return {
    onPointerDown: () => {
      held.current = false
      cancel()
      timer.current = window.setTimeout(() => {
        held.current = true
        onHold()
      }, HOLD_MS)
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (event: MouseEvent) => {
      if (held.current) event.preventDefault()
    },
    onClick: (event: MouseEvent) => {
      if (held.current) event.preventDefault()
    },
  }
}
