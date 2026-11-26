'use client'

import type { RefObject } from 'react'

import { IconButton } from '../IconButton/IconButton'
import { usePrefersReducedMotion } from '../Dial/usePrefersReducedMotion'
import styles from './Rail.module.css'

type Props = { rail: RefObject<HTMLElement | null>; previousLabel: string; nextLabel: string }

// The page is RTL, so "next" scrolls toward the left.
export function RailArrows({ rail, previousLabel, nextLabel }: Props) {
  const reduceMotion = usePrefersReducedMotion()
  const scroll = (direction: 1 | -1) => {
    const el = rail.current
    if (!el) return
    el.scrollBy({ left: -direction * el.clientWidth * 0.75, behavior: reduceMotion ? 'auto' : 'smooth' })
  }
  return (
    <div className={styles.arrows}>
      <IconButton icon="arrowNext" label={previousLabel} onClick={() => scroll(-1)} />
      <IconButton icon="arrow" label={nextLabel} onClick={() => scroll(1)} />
    </div>
  )
}
