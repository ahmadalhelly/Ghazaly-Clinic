'use client'

import { type ReactNode, useRef, useState } from 'react'

import { Section, SectionHead } from '@/components/layout/Section/Section'
import { Button } from '@/components/ui/Button/Button'
import { RailDial } from '@/components/ui/Dial/RailDial'
import { Icon } from '@/components/ui/Icon'
import { railClass } from '@/components/ui/Rail/Rail'
import { RailArrows } from '@/components/ui/Rail/RailArrows'

import { CompareSlider } from './CompareSlider'
import type { Results } from './load-cases'
import styles from './Results.module.css'

type Props = {
  heading: { eyebrow?: string | null; title?: string | null } | undefined
  gateText: string
  results: Results
  showSound: boolean
  videos?: ReactNode
  /** Where «تخطي» takes someone who would rather not see the photos. */
  skipTo?: string
}

const ALL = 'all'

// Before/after photos and result videos stay hidden until the visitor agrees to see them.
export function ResultsSection({ heading, gateText, results, showSound, videos, skipTo = '#doctor' }: Props) {
  const rail = useRef<HTMLDivElement>(null)
  const [agreed, setAgreed] = useState(false)
  const [filter, setFilter] = useState(ALL)
  const chips = [{ key: ALL, label: 'الكل' }, ...results.filters]

  const pick = (key: string) => {
    setFilter(key)
    rail.current?.scrollTo({ left: 0 })
  }

  const agree = () => {
    setAgreed(true)
    requestAnimationFrame(() => rail.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true }))
  }

  return (
    <Section
      id="results"
      gap="clamp(24px, 3vw, 36px)"
      glows={[{ tone: 'deep', size: 720, style: { insetBlockStart: '20%', insetInlineStart: '-15%' } }]}
    >
      <SectionHead
        eyebrow={heading?.eyebrow}
        title={heading?.title}
        aside={<RailArrows rail={rail} previousLabel="الحالة السابقة" nextLabel="الحالة التالية" />}
      />
      {results.filters.length > 1 && (
        <div className={styles.chips} role="group" aria-label="تصفية النتائج">
          {chips.map((chip) => (
            <button key={chip.key} type="button" className={styles.chip} aria-pressed={filter === chip.key} onClick={() => pick(chip.key)}>
              {chip.label}
            </button>
          ))}
        </div>
      )}
      <div className={styles.body} data-agreed={agreed ? '' : undefined}>
        <div className={`${railClass({ centeredOnPhone: true })} ${styles.rail}`} ref={rail} aria-hidden={!agreed} inert={!agreed}>
          {results.cases.map((study) => (
            <figure key={study.id} className={styles.case} hidden={filter !== ALL && study.filter !== filter}>
              <CompareSlider study={study} interactive={agreed} />
              <figcaption>
                <span>{study.procedure}</span>
                <span>{study.label}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        {agreed && (
          <RailDial
            rail={rail}
            labels={results.cases.map((study) => study.procedure)}
            label="اختار الحالة"
            showSound={showSound}
            layoutKey={filter}
          />
        )}
        {agreed && videos && <div className={styles.videos}>{videos}</div>}
        {!agreed && (
          <div className={styles.gate}>
            <div className={`glass-strong ${styles.gateCard}`}>
              <Icon name="eyeOff" size={30} stroke={1.3} />
              <h3>الصور مخفية احتراماً للخصوصية</h3>
              <p>{gateText}</p>
              <div className={styles.gateActions}>
                <Button variant="ink" label="أوافق، اعرض النتائج" onClick={agree} />
                <Button variant="glass" href={skipTo} label="تخطي" />
              </div>
            </div>
          </div>
        )}
      </div>
    </Section>
  )
}
