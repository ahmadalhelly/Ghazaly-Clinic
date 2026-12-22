import { useEffect, useRef, type RefObject } from 'react'

import { DOUBLE_TAP_SCALE, keepInside, photoAfterSwipe, RESTING_VIEW, zoomAt, type Point, type Size, type View } from './zoom'

const TAP_SLOP = 10
const DOUBLE_TAP_MS = 300
const CLOSE_DISTANCE = 110
const WHEEL_ZOOM_SPEED = 0.0022

type Options = {
  stage: RefObject<HTMLElement | null>
  track: RefObject<HTMLElement | null>
  active: boolean
  index: number
  photos: Size[]
  onIndexChange: (index: number) => void
  onClose: () => void
}

type Drag = { start: Point; startedAt: number; view: View; axis: 'x' | 'y' | null }
type Pinch = { distance: number; view: View; focus: Point }

const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

// Swipe between photos, pinch or double-tap to zoom, drag a zoomed photo, pull down to close.
// Moves are written straight to the elements, so following a finger never waits for a render.
export function usePhotoGestures({ stage, track, active, index, photos, onIndexChange, onClose }: Options): void {
  const latest = useRef({ index, photos, onIndexChange, onClose })
  useEffect(() => {
    latest.current = { index, photos, onIndexChange, onClose }
  })

  useEffect(() => {
    const box = stage.current
    const strip = track.current
    if (!active || !box || !strip) return

    const pointers = new Map<number, Point>()
    let view = RESTING_VIEW
    let drag: Drag | null = null
    let pinch: Pinch | null = null
    let lastTap: (Point & { at: number }) | null = null

    const photo = () => strip.children[index]?.firstElementChild as HTMLElement | null | undefined
    const size = (): Size => photos[index] ?? { width: 1, height: 1 }

    const placeStrip = (x: number, y: number) => {
      strip.style.transform = `translate3d(calc(${index * 100}% + ${x}px), ${y}px, 0)`
    }
    const show = (next: View) => {
      view = next
      box.toggleAttribute('data-zoomed', view.scale > 1)
      const el = photo()
      if (el) el.style.transform = `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`
    }
    const settle = () => {
      box.removeAttribute('data-moving')
      show(keepInside(view, box.getBoundingClientRect(), size()))
      placeStrip(0, 0)
    }
    const fromCentre = ({ clientX, clientY }: { clientX: number; clientY: number }): Point => {
      const area = box.getBoundingClientRect()
      return { x: clientX - area.left - area.width / 2, y: clientY - area.top - area.height / 2 }
    }

    const startDrag = (start: Point) => {
      drag = { start, startedAt: performance.now(), view, axis: null }
    }

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      box.setPointerCapture(event.pointerId)
      pointers.set(event.pointerId, fromCentre(event))
      const [first, second] = [...pointers.values()]
      if (first && second) {
        drag = null
        placeStrip(0, 0)
        pinch = { distance: Math.max(1, gap(first, second)), view, focus: middle(first, second) }
      } else if (first) {
        startDrag(first)
      }
    }

    const movePinch = (current: Pinch) => {
      const [first, second] = [...pointers.values()]
      if (!first || !second) return
      const focus = middle(first, second)
      const zoomed = zoomAt(current.view, current.view.scale * (gap(first, second) / current.distance), current.focus)
      show({ ...zoomed, x: zoomed.x + focus.x - current.focus.x, y: zoomed.y + focus.y - current.focus.y })
    }

    const moveDrag = (current: Drag, point: Point) => {
      const x = point.x - current.start.x
      const y = point.y - current.start.y
      if (view.scale > 1) {
        show(keepInside({ ...current.view, x: current.view.x + x, y: current.view.y + y }, box.getBoundingClientRect(), size()))
        return
      }
      if (!current.axis && Math.hypot(x, y) > TAP_SLOP) current.axis = Math.abs(x) > Math.abs(y) ? 'x' : 'y'
      if (current.axis === 'x') placeStrip(x, 0)
      if (current.axis === 'y') placeStrip(0, Math.max(0, y))
    }

    const onMove = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return
      const point = fromCentre(event)
      pointers.set(event.pointerId, point)
      box.setAttribute('data-moving', '')
      if (pinch) movePinch(pinch)
      else if (drag) moveDrag(drag, point)
    }

    const tap = (point: Point) => {
      const now = performance.now()
      if (lastTap && now - lastTap.at < DOUBLE_TAP_MS && gap(lastTap, point) < TAP_SLOP * 3) {
        lastTap = null
        show(keepInside(view.scale > 1 ? RESTING_VIEW : zoomAt(view, DOUBLE_TAP_SCALE, point), box.getBoundingClientRect(), size()))
        return
      }
      lastTap = { ...point, at: now }
    }

    const endDrag = (current: Drag, point: Point) => {
      const x = point.x - current.start.x
      const y = point.y - current.start.y
      if (Math.hypot(x, y) <= TAP_SLOP) {
        tap(point)
        return
      }
      if (view.scale > 1) return
      if (current.axis === 'y' && y > CLOSE_DISTANCE) latest.current.onClose()
      if (current.axis === 'x') {
        const next = photoAfterSwipe(index, photos.length, x, performance.now() - current.startedAt, box.clientWidth)
        if (next !== index) latest.current.onIndexChange(next)
      }
    }

    const onUp = (event: PointerEvent) => {
      if (!pointers.delete(event.pointerId)) return
      const point = fromCentre(event)
      if (pinch) {
        pinch = null
        const [remaining] = pointers.values()
        settle()
        if (remaining) startDrag(remaining)
        return
      }
      const finished = drag
      drag = null
      settle()
      if (finished && event.type === 'pointerup') endDrag(finished, point)
    }

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      show(keepInside(zoomAt(view, view.scale * Math.exp(-event.deltaY * WHEEL_ZOOM_SPEED), fromCentre(event)), box.getBoundingClientRect(), size()))
    }

    settle()
    box.addEventListener('pointerdown', onDown)
    box.addEventListener('pointermove', onMove)
    box.addEventListener('pointerup', onUp)
    box.addEventListener('pointercancel', onUp)
    box.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('resize', settle)
    return () => {
      show(RESTING_VIEW)
      box.removeEventListener('pointerdown', onDown)
      box.removeEventListener('pointermove', onMove)
      box.removeEventListener('pointerup', onUp)
      box.removeEventListener('pointercancel', onUp)
      box.removeEventListener('wheel', onWheel)
      window.removeEventListener('resize', settle)
    }
  }, [stage, track, active, index, photos])
}
