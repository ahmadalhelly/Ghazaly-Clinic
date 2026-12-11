import { useEffect, type RefObject } from 'react'

const LOCK_DISTANCE = 10
const FLICK_DISTANCE = 60

function scrollsSideways(target: EventTarget | null): boolean {
  for (let node = target instanceof Element ? target : null; node && node !== document.body; node = node.parentElement) {
    if (node.matches('input, textarea, select, [contenteditable="true"]')) return true
    if (node.scrollWidth > node.clientWidth + 1) {
      const overflow = getComputedStyle(node).overflowX
      if (overflow === 'auto' || overflow === 'scroll') return true
    }
  }
  return false
}

type Drag = { x: number; y: number; width: number; dx: number; locked: boolean | null }

// The drawer follows the finger and then settles open or shut. It sits on the right in Arabic, so it hides by moving right.
export function useDrawerSwipe(drawer: RefObject<HTMLElement | null>, enabled: boolean, open: boolean, setOpen: (open: boolean) => void) {
  useEffect(() => {
    const element = drawer.current
    if (!enabled || !element) return
    const direction = document.documentElement.dir === 'rtl' ? 1 : -1
    let drag: Drag | null = null

    const offsetFor = (dx: number, width: number) => {
      const moved = dx * direction
      return Math.min(width, Math.max(0, open ? moved : width + moved))
    }

    const settle = (next: boolean) => {
      element.style.transition = ''
      element.style.transform = next ? 'none' : `translateX(${direction * 100}%)`
      const clear = () => {
        element.style.transform = ''
        element.style.visibility = ''
      }
      element.addEventListener('transitionend', clear, { once: true })
      setTimeout(clear, 400)
      if (next !== open) setOpen(next)
    }

    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0]
      drag =
        event.touches.length === 1 && touch && (open || !scrollsSideways(event.target))
          ? { x: touch.clientX, y: touch.clientY, width: element.offsetWidth, dx: 0, locked: null }
          : null
    }

    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!drag || !touch) return
      const dx = touch.clientX - drag.x
      const dy = touch.clientY - drag.y
      if (drag.locked === null) {
        if (Math.abs(dx) > LOCK_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.2) drag.locked = true
        else if (Math.abs(dy) > LOCK_DISTANCE) drag = null
        if (!drag?.locked) return
      }
      drag.dx = dx
      element.style.transition = 'none'
      element.style.visibility = 'visible'
      element.style.transform = `translateX(${direction * offsetFor(dx, drag.width)}px)`
    }

    const onEnd = () => {
      if (!drag?.locked) {
        drag = null
        return
      }
      const { dx, width } = drag
      drag = null
      const towardOpen = -dx * direction
      const flicked = Math.abs(dx) > FLICK_DISTANCE
      settle(flicked ? towardOpen > 0 : offsetFor(dx, width) < width / 2)
    }

    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchmove', onMove, { passive: true })
    document.addEventListener('touchend', onEnd, { passive: true })
    document.addEventListener('touchcancel', onEnd, { passive: true })
    return () => {
      document.removeEventListener('touchstart', onStart)
      document.removeEventListener('touchmove', onMove)
      document.removeEventListener('touchend', onEnd)
      document.removeEventListener('touchcancel', onEnd)
    }
  }, [drawer, enabled, open, setOpen])
}
