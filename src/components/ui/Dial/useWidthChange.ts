'use client'

import { useEffect, useRef } from 'react'

// Phones fire resize whenever the address bar slides; only a width change needs a new layout.
export function useWidthChange(onChange: () => void): void {
  const latest = useRef(onChange)
  useEffect(() => {
    latest.current = onChange
  })
  useEffect(() => {
    let width = window.innerWidth
    let frame = 0
    const handle = () => {
      if (window.innerWidth === width) return
      width = window.innerWidth
      // Measure once the new layout has settled (rotation and zoom fire resize before it does).
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => latest.current())
    }
    window.addEventListener('resize', handle)
    return () => {
      window.removeEventListener('resize', handle)
      cancelAnimationFrame(frame)
    }
  }, [])
}
