'use client'

import { useEffect, useRef } from 'react'

const DURATION_MS = 1400
const START_DELAY_MS = 900

// The real number is rendered on the server; the count-up only plays on top when the stat scrolls into view.
export function Counter({ value }: { value: number }) {
  const node = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = node.current
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off'
    if (!el || quiet || !('IntersectionObserver' in window)) return
    let frame = 0
    let timer = 0
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        observer.disconnect()
        timer = window.setTimeout(() => {
          let start = 0
          const step = (t: number) => {
            if (!start) start = t
            const k = Math.min(1, (t - start) / DURATION_MS)
            el.textContent = String(Math.round(value * (1 - Math.pow(1 - k, 3))))
            if (k < 1) frame = requestAnimationFrame(step)
          }
          frame = requestAnimationFrame(step)
        }, START_DELAY_MS)
      },
      { threshold: 0.6 },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
      el.textContent = String(value)
    }
  }, [value])

  return <span ref={node}>{value}</span>
}
