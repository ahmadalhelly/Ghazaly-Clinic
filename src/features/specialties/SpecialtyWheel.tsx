'use client'

import { type ReactNode, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/Button/Button'
import { createDial, type Dial } from '@/components/ui/Dial/dial'
import { usePrefersReducedMotion } from '@/components/ui/Dial/usePrefersReducedMotion'
import { useWidthChange } from '@/components/ui/Dial/useWidthChange'
import { Icon } from '@/components/ui/Icon'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import { Photo } from '@/components/ui/Photo/Photo'
import { SoundToggle } from '@/components/ui/SoundToggle/SoundToggle'
import type { Specialty } from '@/domain/procedure'
import { sendVisit } from '@/lib/visit-beacon'

import { ProcedureSheet } from './ProcedureSheet'
import styles from './Specialties.module.css'

const DESKTOP = '(min-width: 901px)'
const ARROW_STEP: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, ArrowLeft: 1, ArrowRight: -1 }

type Props = { specialties: Specialty[]; whatsapp: string; showSound: boolean; extras?: Partial<Record<number, ReactNode>> }

// Desktop: a vertical wheel beside a large picture. Phones: the picture first, then a horizontal dial.
export function SpecialtyWheel({ specialties, whatsapp, showSound, extras }: Props) {
  const [active, setActive] = useState(0)
  const [details, setDetails] = useState<Specialty | null>(null)
  const showDetails = (specialty: Specialty) => {
    setDetails(specialty)
    sendVisit({ kind: 'specialty', specialty: specialty.id })
  }
  const list = useRef<HTMLDivElement>(null)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const dial = useRef<Dial | null>(null)
  const activeRef = useRef(0)
  const reduceMotion = usePrefersReducedMotion()

  useEffect(() => {
    activeRef.current = active
  }, [active])

  useEffect(() => {
    const el = list.current
    if (!el) return
    const media = window.matchMedia(DESKTOP)
    const instance = createDial(el, () => tabs.current.filter((tab): tab is HTMLButtonElement => tab !== null), {
      axis: () => (media.matches ? 'y' : 'x'),
      reduceMotion,
      onChange: (k) => setActive(k),
    })
    dial.current = instance
    const layout = () => {
      instance.measure()
      instance.jump(activeRef.current)
    }
    layout()
    media.addEventListener('change', layout)
    void document.fonts?.ready.then(layout)
    return () => {
      media.removeEventListener('change', layout)
      instance.destroy()
      dial.current = null
    }
  }, [reduceMotion])

  useWidthChange(() => {
    dial.current?.measure()
    dial.current?.jump(activeRef.current)
  })

  const step = (direction: number) => {
    const k = Math.max(0, Math.min(specialties.length - 1, activeRef.current + direction))
    dial.current?.goTo(k, true)
    return k
  }

  return (
    <div className={styles.wheel}>
      <div className={styles.side}>
        {showSound && <SoundToggle className={styles.sound} />}
        <div className={styles.list} ref={list}>
          <ol
            className={styles.track}
            role="tablist"
            aria-label="اختار التخصص"
            aria-orientation="vertical"
            onKeyDown={(event) => {
              const direction = ARROW_STEP[event.key]
              if (!direction) return
              event.preventDefault()
              tabs.current[step(direction)]?.focus()
            }}
          >
            {specialties.map((specialty, k) => (
              <li key={specialty.id} role="presentation">
                <button
                  type="button"
                  role="tab"
                  id={`spec-tab-${k}`}
                  aria-controls={`spec-panel-${k}`}
                  aria-selected={k === active}
                  tabIndex={k === active ? 0 : -1}
                  className={styles.item}
                  ref={(node) => {
                    tabs.current[k] = node
                  }}
                  onClick={() => dial.current?.goTo(k, true)}
                >
                  <span className={`ltr ${styles.number}`}>{String(k + 1).padStart(2, '0')}</span>
                  <span>{specialty.name}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className={styles.nav}>
          <IconButton icon="arrowUp" label="التخصص السابق" onClick={() => step(-1)} />
          <IconButton icon="arrowDown" label="التخصص التالي" onClick={() => step(1)} />
        </div>
      </div>
      <div className={styles.stage}>
        {specialties.map((specialty, k) => (
          <div
            key={specialty.id}
            id={`spec-panel-${k}`}
            role="tabpanel"
            aria-labelledby={`spec-tab-${k}`}
            inert={k !== active}
            className={styles.panel}
            data-on={k === active ? '' : undefined}
          >
            <Photo picture={specialty.photo} sizes="(min-width: 901px) 58vw, 100vw" className={styles.media} decorative />
            <span className={`ltr ${styles.term}`}>{specialty.term}</span>
            <div className={`glass-strong ${styles.card}`}>
              <h3>{specialty.name}</h3>
              <p>{specialty.summary}</p>
              <div className={styles.actions}>
                <Button variant="book" small label="احجز كشف" data-book="" data-book-procedure={specialty.name} />
                <Button variant="glass" small label="تفاصيل العمليات" icon={<Icon name="arrow" size={16} />} onClick={() => showDetails(specialty)} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <ProcedureSheet specialty={details} whatsapp={whatsapp} extra={details ? extras?.[details.id] : undefined} onClose={() => setDetails(null)} />
    </div>
  )
}
