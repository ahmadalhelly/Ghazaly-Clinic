'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'

import { SoundToggle } from '../SoundToggle/SoundToggle'
import { createDial, type Dial } from './dial'
import styles from './Dial.module.css'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'
import { useWidthChange } from './useWidthChange'

type Props = {
  rail: RefObject<HTMLElement | null>
  labels: string[]
  label: string
  showSound: boolean
  /** Changes whenever cards are shown, hidden or revealed, so the dial lays itself out again. */
  layoutKey: string
  className?: string
}

const middle = (r: DOMRect) => r.left + r.width / 2

// Phones get a dial under a card rail: turning it moves the rail, and swiping the rail turns it.
export function RailDial({ rail, labels, label, showSound, layoutKey, className }: Props) {
  const list = useRef<HTMLDivElement>(null)
  const items = useRef<(HTMLButtonElement | null)[]>([])
  const dial = useRef<Dial | null>(null)
  const layoutRef = useRef<(keep: boolean) => void>(() => undefined)
  const [current, setCurrent] = useState(0)
  const reduceMotion = usePrefersReducedMotion()

  useEffect(() => {
    const railEl = rail.current
    const listEl = list.current
    if (!railEl || !listEl) return
    const cards = () => Array.from(railEl.children) as HTMLElement[]
    const buttons = () => items.current.filter((item): item is HTMLButtonElement => item !== null)
    let index = 0
    let fromDial = false
    let timer = 0

    const offCenter = (k: number) => {
      const card = cards()[k]
      return card ? middle(card.getBoundingClientRect()) - middle(railEl.getBoundingClientRect()) : 0
    }
    const mark = (k: number) => {
      index = k
      setCurrent(k)
    }
    const railTo = (k: number, instant: boolean) => {
      const delta = offCenter(k)
      if (Math.abs(delta) < 2) return
      fromDial = !instant
      railEl.scrollBy({ left: delta, behavior: instant || reduceMotion ? 'auto' : 'smooth' })
    }
    // Side padding lets the first and last card reach the centre mark.
    const pad = () => {
      if (!listEl.clientWidth) {
        railEl.style.paddingInline = ''
        railEl.style.scrollPaddingInline = ''
        return
      }
      const first = cards().find((card) => !card.hidden)
      if (!first) return
      railEl.style.paddingInline = `${Math.max(0, (railEl.clientWidth - first.getBoundingClientRect().width) / 2)}px`
      railEl.style.scrollPaddingInline = '0px'
    }

    const instance = createDial(listEl, buttons, {
      axis: () => 'x',
      reduceMotion,
      onChange: (k, how) => {
        mark(k)
        if (how === 'settle') railTo(k, false)
      },
    })
    dial.current = instance

    const onScroll = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (fromDial) {
          fromDial = false
          return
        }
        let best = -1
        let bestDistance = Infinity
        cards().forEach((card, k) => {
          if (card.hidden) return
          const distance = Math.abs(offCenter(k))
          if (distance < bestDistance) {
            bestDistance = distance
            best = k
          }
        })
        if (best >= 0 && best !== index) instance.goTo(best, true, true)
      }, 120)
    }
    railEl.addEventListener('scroll', onScroll, { passive: true })

    layoutRef.current = (keep: boolean) => {
      const all = cards()
      buttons().forEach((button, k) => {
        if (button.parentElement) button.parentElement.hidden = all[k]?.hidden ?? true
      })
      const k = keep && all[index] && !all[index].hidden ? index : all.findIndex((card) => !card.hidden)
      pad()
      if (k < 0 || !listEl.clientWidth) return
      instance.measure()
      instance.jump(k)
      mark(k)
      railTo(k, true)
    }
    layoutRef.current(false)
    void document.fonts?.ready.then(() => layoutRef.current(true))

    return () => {
      window.clearTimeout(timer)
      railEl.removeEventListener('scroll', onScroll)
      instance.destroy()
      dial.current = null
    }
  }, [rail, reduceMotion])

  useEffect(() => {
    requestAnimationFrame(() => layoutRef.current(false))
  }, [layoutKey])

  useWidthChange(() => layoutRef.current(true))

  return (
    <div className={[styles.wrap, className].filter(Boolean).join(' ')}>
      <div className={styles.list} ref={list}>
        <ol className={styles.track} aria-label={label}>
          {labels.map((text, k) => (
            <li key={k}>
              <button
                type="button"
                className={styles.item}
                ref={(node) => {
                  items.current[k] = node
                }}
                aria-current={k === current ? 'true' : undefined}
                onClick={() => dial.current?.goTo(k, true)}
              >
                {text}
              </button>
            </li>
          ))}
        </ol>
      </div>
      {showSound && <SoundToggle className={styles.sound} />}
    </div>
  )
}
