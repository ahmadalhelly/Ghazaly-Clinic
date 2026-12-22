'use client'

import Link from 'next/link'
import { useRef, useState, type ReactNode } from 'react'

import { RailDial } from '@/components/ui/Dial/RailDial'
import { ALL, FilterChips } from '@/components/ui/FilterChips/FilterChips'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import { railClass } from '@/components/ui/Rail/Rail'

import { CaseViewer } from './CaseViewer'
import { CompareSlider } from './CompareSlider'
import type { Results } from './load-cases'
import styles from './ResultsBoard.module.css'
import { ResultsGate } from './ResultsGate'

type Props = { results: Results; gateText: string; showSound: boolean; videos?: ReactNode }

// Phones swipe one case at a time; larger screens lay every case out in a grid.
export function ResultsBoard({ results, gateText, showSound, videos }: Props) {
  const rail = useRef<HTMLDivElement>(null)
  const [agreed, setAgreed] = useState(false)
  const [filter, setFilter] = useState(ALL)
  const [openId, setOpenId] = useState<string | null>(null)
  const isShown = (key: string) => filter === ALL || key === filter

  const pick = (key: string) => {
    setFilter(key)
    rail.current?.scrollTo({ left: 0 })
  }

  return (
    <>
      <FilterChips label="تصفية النتائج" filters={results.filters} active={filter} onPick={pick} />
      <div className={styles.body} data-agreed={agreed ? '' : undefined}>
        <div className={`${railClass({ centeredOnPhone: true })} ${styles.board}`} ref={rail} aria-hidden={!agreed} inert={!agreed}>
          {results.cases.map((study) => (
            <figure key={study.id} className={styles.case} hidden={!isShown(study.filter)}>
              <CompareSlider study={study} interactive={agreed} sizes="(min-width: 1001px) 400px, (min-width: 721px) 46vw, 70vw" />
              <figcaption>
                <div>
                  {study.procedureSlug ? <Link href={`/procedures/${study.procedureSlug}`}>{study.procedure}</Link> : study.procedure}
                  <small>{study.label}</small>
                </div>
                <IconButton icon="expand" label={`كبّر: ${study.procedure}`} onClick={() => setOpenId(study.id)} />
              </figcaption>
            </figure>
          ))}
        </div>
        {!agreed && <ResultsGate text={gateText} skipTo="/" onAgree={() => setAgreed(true)} />}
      </div>
      {agreed && (
        <RailDial rail={rail} labels={results.cases.map((study) => study.procedure)} label="اختار الحالة" showSound={showSound} layoutKey={filter} />
      )}
      {agreed && videos}
      <CaseViewer
        cases={results.cases.filter((study) => isShown(study.filter))}
        openId={openId}
        onChange={setOpenId}
        onClose={() => setOpenId(null)}
      />
    </>
  )
}
