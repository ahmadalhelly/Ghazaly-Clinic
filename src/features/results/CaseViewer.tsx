'use client'

import { useEffect, useRef } from 'react'

import { IconButton } from '@/components/ui/IconButton/IconButton'

import styles from './CaseViewer.module.css'
import { CompareSlider } from './CompareSlider'
import type { CaseStudy } from './load-cases'

type Props = { cases: CaseStudy[]; openId: string | null; onChange: (id: string) => void; onClose: () => void }

export function CaseViewer({ cases, openId, onChange, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const index = cases.findIndex((study) => study.id === openId)
  const study = cases[index]
  const isOpen = study !== undefined

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (isOpen && !el.open) el.showModal()
    else if (!isOpen && el.open) el.close()
  }, [isOpen])

  const step = (by: 1 | -1) => {
    const next = cases[index + by]
    if (next) onChange(next.id)
  }

  return (
    <dialog ref={dialog} dir="rtl" className={styles.viewer} aria-label={study ? `قبل وبعد: ${study.procedure}` : 'قبل وبعد'} onClose={onClose}>
      {study && (
        <div className={styles.layout}>
          <div className={styles.top}>
            <div>
              <h2>{study.procedure}</h2>
              <span>{study.label}</span>
            </div>
            <IconButton icon="close" label="إغلاق" className={styles.button} onClick={() => dialog.current?.close()} />
          </div>
          <div className={styles.frame}>
            <CompareSlider key={study.id} study={study} interactive sizes="(min-width: 901px) 900px, 100vw" />
          </div>
          {cases.length > 1 && (
            <div className={styles.steps}>
              <IconButton icon="arrowNext" label="الحالة السابقة" className={styles.button} disabled={index === 0} onClick={() => step(-1)} />
              <span className="ltr" role="status" aria-label={`حالة ${index + 1} من ${cases.length}`}>
                {index + 1} / {cases.length}
              </span>
              <IconButton
                icon="arrow"
                label="الحالة التالية"
                className={styles.button}
                disabled={index === cases.length - 1}
                onClick={() => step(1)}
              />
            </div>
          )}
        </div>
      )}
    </dialog>
  )
}
