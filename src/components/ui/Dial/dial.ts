'use client'

import { tick } from './feedback'

export type DialChange = 'live' | 'settle' | 'program'

type Options = {
  axis: () => 'x' | 'y'
  onChange: (index: number, how: DialChange) => void
  reduceMotion: boolean
}

export type Dial = {
  measure: () => void
  jump: (index: number) => void
  goTo: (index: number, withFeel: boolean, quiet?: boolean) => void
  destroy: () => void
}

const DRAG_THRESHOLD_PX = 5
const FRICTION = 0.945
const STOP_VELOCITY = 0.03
const FLICK_VELOCITY = 0.12
const RUBBER = 0.35

// A dial follows the finger 1:1, keeps spinning after a flick, and clicks at every stop.
// It moves the track with transforms only, so it never fights the page's own scrolling.
export function createDial(list: HTMLElement, items: () => HTMLElement[], options: Options): Dial {
  const track = list.firstElementChild as HTMLElement
  let offset = 0
  let size = 0
  let centers: (number | null)[] = []
  let current = -1
  let felt = false
  let frame = 0
  let velocity = 0
  let wheelTimer = 0
  let justDragged = false
  let drag: { id: number; origin: number; last: number; t: number; base: number; moved: boolean } | null = null

  const horizontal = () => options.axis() === 'x'
  const visible = () => centers.flatMap((center, k) => (center === null ? [] : [k]))
  const offsetFor = (k: number) => size / 2 - (centers[k] ?? 0)

  function bounds() {
    const offsets = visible().map(offsetFor)
    return { lo: Math.min(...offsets), hi: Math.max(...offsets) }
  }

  function nearest(): number {
    let best = -1
    let bestDistance = Infinity
    for (const k of visible()) {
      const distance = Math.abs((centers[k] ?? 0) + offset - size / 2)
      if (distance < bestDistance) {
        bestDistance = distance
        best = k
      }
    }
    return best
  }

  function apply(how: DialChange = 'live') {
    const x = horizontal()
    const half = size / 2 || 1
    track.style.transform = x ? `translate3d(${offset.toFixed(2)}px,0,0)` : `translate3d(0,${offset.toFixed(2)}px,0)`
    items().forEach((item, k) => {
      const center = centers[k]
      if (center === null || center === undefined) return
      const d = Math.max(-1, Math.min(1, (center + offset - half) / half))
      const a = Math.abs(d)
      item.style.transform = x
        ? `translateY(${(d * d * 12).toFixed(1)}px) rotate(${(d * 9).toFixed(1)}deg) scale(${(1 - a * 0.16).toFixed(3)})`
        : `translateX(${(-d * d * 34).toFixed(1)}px) scale(${(1.14 - a * 0.42).toFixed(3)})`
      item.style.opacity = (1 - a * (x ? 0.55 : 0.78)).toFixed(2)
    })
    const k = nearest()
    if (k !== current && k >= 0) {
      current = k
      if (felt) tick()
      options.onChange(k, how)
    }
  }

  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
  }

  function animateTo(target: number, duration: number, done?: () => void) {
    stop()
    const from = offset
    const ms = options.reduceMotion ? 1 : duration
    let start = 0
    const step = (t: number) => {
      if (!start) start = t
      const k = Math.min(1, (t - start) / ms)
      offset = from + (target - from) * (1 - Math.pow(1 - k, 3))
      apply()
      if (k < 1) frame = requestAnimationFrame(step)
      else {
        frame = 0
        felt = false
        done?.()
      }
    }
    step(performance.now())
  }

  function settle() {
    const k = nearest()
    if (k < 0) return
    animateTo(offsetFor(k), 260, () => options.onChange(k, 'settle'))
  }

  function glide() {
    let last = performance.now()
    stop()
    const step = (t: number) => {
      const dt = Math.min(32, t - last)
      const { lo, hi } = bounds()
      last = t
      offset += velocity * dt
      velocity *= Math.pow(FRICTION, dt / 16)
      if (offset > hi + 40 || offset < lo - 40) velocity *= 0.5
      apply()
      if (Math.abs(velocity) > STOP_VELOCITY) frame = requestAnimationFrame(step)
      else {
        frame = 0
        settle()
      }
    }
    frame = requestAnimationFrame(step)
  }

  function rubber(next: number): number {
    const { lo, hi } = bounds()
    if (next > hi) return hi + (next - hi) * RUBBER
    if (next < lo) return lo + (next - lo) * RUBBER
    return next
  }

  const point = (event: PointerEvent) => (horizontal() ? event.clientX : event.clientY)

  function onPointerDown(event: PointerEvent) {
    if (event.button !== 0) return
    stop()
    const p = point(event)
    drag = { id: event.pointerId, origin: p, last: p, t: performance.now(), base: offset, moved: false }
    velocity = 0
  }

  function onPointerMove(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return
    const p = point(event)
    const now = performance.now()
    if (!drag.moved) {
      if (Math.abs(p - drag.origin) < DRAG_THRESHOLD_PX) return
      drag.moved = true
      try {
        list.setPointerCapture(event.pointerId)
      } catch {
        // The pointer may already be gone (for example a cancelled touch).
      }
      list.dataset.dragging = 'true'
    }
    felt = true
    const v = (p - drag.last) / Math.max(1, now - drag.t)
    velocity = velocity * 0.25 + v * 0.75
    drag.last = p
    drag.t = now
    offset = rubber(drag.base + (p - drag.origin))
    apply()
  }

  function release(event?: PointerEvent) {
    if (!drag || (event && event.pointerId !== drag.id)) return
    const moved = drag.moved
    if (performance.now() - drag.t > 90) velocity = 0
    drag = null
    delete list.dataset.dragging
    if (!moved) return
    justDragged = true
    setTimeout(() => {
      justDragged = false
    }, 0)
    if (Math.abs(velocity) > FLICK_VELOCITY) glide()
    else settle()
  }

  function onPointerCancel(event: PointerEvent) {
    if (drag?.moved) release(event)
    else drag = null
  }

  function swallowClickAfterDrag(event: MouseEvent) {
    if (!justDragged) return
    event.preventDefault()
    event.stopPropagation()
  }

  function onWheel(event: WheelEvent) {
    if (horizontal()) return
    const dy = event.deltaY * (event.deltaMode === 1 ? 18 : 0.55)
    const { lo, hi } = bounds()
    // At either end the wheel goes back to scrolling the page.
    if ((offset >= hi - 0.5 && dy < 0) || (offset <= lo + 0.5 && dy > 0)) return
    event.preventDefault()
    stop()
    felt = true
    offset = Math.max(lo, Math.min(hi, offset - dy))
    apply()
    window.clearTimeout(wheelTimer)
    wheelTimer = window.setTimeout(() => {
      felt = true
      settle()
    }, 150)
  }

  list.addEventListener('pointerdown', onPointerDown)
  list.addEventListener('pointermove', onPointerMove)
  list.addEventListener('pointerup', release)
  list.addEventListener('pointercancel', onPointerCancel)
  list.addEventListener('click', swallowClickAfterDrag, true)
  list.addEventListener('wheel', onWheel, { passive: false })

  return {
    measure() {
      const x = horizontal()
      track.style.transform = 'none'
      size = x ? list.clientWidth : list.clientHeight
      const box = list.getBoundingClientRect()
      centers = items().map((item) => {
        const row = item.parentElement
        if (!row || row.hidden) return null
        const r = row.getBoundingClientRect()
        return x ? r.left + r.width / 2 - box.left - list.clientLeft : r.top + r.height / 2 - box.top - list.clientTop
      })
    },
    jump(k) {
      stop()
      felt = false
      if (centers[k] === null || centers[k] === undefined) return
      offset = offsetFor(k)
      current = k
      apply('program')
    },
    goTo(k, withFeel, quiet = false) {
      if (centers[k] === null || centers[k] === undefined) return
      felt = withFeel
      const distance = Math.abs(offsetFor(k) - offset)
      animateTo(offsetFor(k), Math.min(700, 240 + distance * 0.9), () => options.onChange(k, quiet ? 'program' : 'settle'))
    },
    destroy() {
      stop()
      window.clearTimeout(wheelTimer)
      list.removeEventListener('pointerdown', onPointerDown)
      list.removeEventListener('pointermove', onPointerMove)
      list.removeEventListener('pointerup', release)
      list.removeEventListener('pointercancel', onPointerCancel)
      list.removeEventListener('click', swallowClickAfterDrag, true)
      list.removeEventListener('wheel', onWheel)
    },
  }
}
