'use client'

import { useLayoutEffect, useRef, useState } from 'react'

type Props = {
  text: string
  className?: string
  minScale?: number
  firstWordFallback?: boolean
}

type Fit = { shown: string; size: number | null }

const firstWord = (text: string) => text.trim().split(/\s+/)[0] ?? text

let ruler: CanvasRenderingContext2D | null = null

function widthOf(text: string, font: string): number {
  ruler ??= document.createElement('canvas').getContext('2d')
  if (!ruler) return 0
  ruler.font = font
  return ruler.measureText(text).width
}

// Shrinks the text until it fits its box; a name too long even at the smallest size falls back to its first word.
export function FitText({ text, className, minScale = 0.72, firstWordFallback = false }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const [fit, setFit] = useState<Fit>({ shown: text, size: null })

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      const room = element.clientWidth
      if (!room) return
      const inline = element.style.fontSize
      element.style.fontSize = ''
      const style = getComputedStyle(element)
      const base = parseFloat(style.fontSize)
      const font = `${style.fontWeight} ${base}px ${style.fontFamily}`
      element.style.fontSize = inline
      const full = widthOf(text, font)
      const shown = firstWordFallback && full * minScale > room ? firstWord(text) : text
      const need = shown === text ? full : widthOf(shown, font)
      const size = need > room ? Math.floor(base * Math.max(minScale, room / need) * 10) / 10 : null
      setFit((now) => (now.shown === shown && now.size === size ? now : { shown, size }))
    }
    measure()
    const watcher = new ResizeObserver(measure)
    if (element.parentElement) watcher.observe(element.parentElement)
    return () => watcher.disconnect()
  }, [text, minScale, firstWordFallback])

  return (
    <span
      ref={ref}
      className={className ? `gz-fit ${className}` : 'gz-fit'}
      style={fit.size ? { fontSize: `${fit.size}px` } : undefined}
      title={fit.shown === text ? undefined : text}
    >
      {fit.shown}
    </span>
  )
}
