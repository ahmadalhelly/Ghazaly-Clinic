import { useEffect, type RefObject } from 'react'

const CLOSE_DISTANCE = 110
const CLOSE_SPEED = 0.6

// Dragging a panel down from its top edge follows the finger and dismisses it past a distance or on a quick flick.
export function useSwipeDown(panel: RefObject<HTMLElement | null>, onDismiss: () => void) {
  useEffect(() => {
    const el = panel.current
    if (!el) return

    let startX = 0
    let startY = 0
    let startAt = 0
    let offset = 0
    let tracking = false

    const reset = () => {
      el.style.transition = ''
      el.style.transform = ''
      offset = 0
      tracking = false
    }

    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (event.touches.length !== 1 || !touch || el.scrollTop > 0) return
      startX = touch.clientX
      startY = touch.clientY
      startAt = event.timeStamp
      tracking = true
    }

    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!tracking || !touch) return
      const delta = touch.clientY - startY
      if (offset === 0 && Math.abs(touch.clientX - startX) > Math.abs(delta)) {
        tracking = false
        return
      }
      if (delta <= 0 || el.scrollTop > 0) {
        if (offset > 0) reset()
        return
      }
      event.preventDefault()
      offset = delta
      el.style.transition = 'none'
      el.style.transform = `translateY(${delta}px)`
    }

    const onEnd = (event: TouchEvent) => {
      if (!tracking) return
      const speed = offset / Math.max(event.timeStamp - startAt, 1)
      const dismiss = offset > CLOSE_DISTANCE || (offset > 30 && speed > CLOSE_SPEED)
      if (!dismiss) {
        el.style.transition = 'transform 0.25s ease'
        el.style.transform = ''
        tracking = false
        offset = 0
        return
      }
      el.style.transition = 'transform 0.2s ease'
      el.style.transform = 'translateY(100%)'
      window.setTimeout(() => {
        reset()
        onDismiss()
      }, 180)
    }

    el.addEventListener('touchstart', onStart, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: false })
    el.addEventListener('touchend', onEnd)
    el.addEventListener('touchcancel', reset)
    return () => {
      el.removeEventListener('touchstart', onStart)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onEnd)
      el.removeEventListener('touchcancel', reset)
      reset()
    }
  }, [panel, onDismiss])
}
