'use client'

import { useRef, useState, type CSSProperties } from 'react'

import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo/Photo'

import type { CaseStudy } from './load-cases'
import styles from './Results.module.css'

type Props = { study: CaseStudy; interactive: boolean; sizes?: string }

// Drag the knob, click anywhere with a mouse, or use the arrow keys on the hidden range input.
// The frame is laid out left-to-right on purpose: "before" stays on the right in both directions.
export function CompareSlider({ study, interactive, sizes = '(min-width: 721px) 340px, 76vw' }: Props) {
  const frame = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState(50)
  const [dragging, setDragging] = useState(false)

  const moveTo = (clientX: number) => {
    const box = frame.current?.getBoundingClientRect()
    if (!box) return
    setPosition(Math.round(Math.max(0, Math.min(1, (clientX - box.left) / box.width)) * 100))
  }

  return (
    <div
      ref={frame}
      dir="ltr"
      className={styles.compare}
      data-dragging={dragging ? '' : undefined}
      style={{ '--pos': `${position}%` } as CSSProperties}
      onClick={(event) => {
        if ((event.nativeEvent as PointerEvent).pointerType === 'mouse' && event.target === event.currentTarget) moveTo(event.clientX)
      }}
    >
      <div className={`${styles.side} ${styles.before}`} data-muted={study.standIn ? '' : undefined}>
        <Photo picture={study.before} sizes={sizes} className={styles.media} />
        <span className={styles.sideLabel}>قبل</span>
      </div>
      <div className={`${styles.side} ${styles.after}`}>
        <Photo picture={study.after} sizes={sizes} className={styles.media} />
        <span className={styles.sideLabel}>بعد</span>
      </div>
      <span className={styles.bar} />
      <span
        className={`glass-strong ${styles.knob}`}
        onPointerDown={(event) => {
          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          setDragging(true)
          moveTo(event.clientX)
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) moveTo(event.clientX)
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
      >
        <Icon name="swap" size={18} />
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={position}
        tabIndex={interactive ? 0 : -1}
        aria-label={`قارن قبل وبعد: ${study.procedure}`}
        onChange={(event) => setPosition(Number(event.target.value))}
      />
    </div>
  )
}
