'use client'

import { useRef, useState, type ReactNode } from 'react'

import { Icon } from '@/components/ui/Icon'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import { Photo } from '@/components/ui/Photo/Photo'
import { PhotoViewer } from '@/components/ui/PhotoViewer/PhotoViewer'
import type { Picture } from '@/domain/media'

import styles from './ProcedureGallery.module.css'

type Props = { photos: Picture[]; title: string; children?: ReactNode }

export function ProcedureGallery({ photos, title, children }: Props) {
  const rail = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(0)
  const [viewing, setViewing] = useState<number | null>(null)

  const goTo = (index: number, behavior: ScrollBehavior = 'smooth') => {
    const el = rail.current
    // The page is RTL: scroll positions run from zero downwards.
    el?.scrollTo({ left: -index * el.clientWidth, behavior })
  }

  const showInViewer = (index: number) => {
    setViewing(index)
    goTo(index, 'instant')
  }

  return (
    <div className={styles.gallery} role="group" aria-label={`صور ${title}`}>
      <div
        ref={rail}
        className={styles.rail}
        onScroll={({ currentTarget }) => setCurrent(Math.round(Math.abs(currentTarget.scrollLeft) / currentTarget.clientWidth))}
      >
        {photos.map((photo, k) => (
          <button
            key={photo.src}
            type="button"
            className={styles.slide}
            aria-label={`كبّر صورة ${k + 1} من ${photos.length}`}
            onClick={() => setViewing(k)}
          >
            <Photo picture={photo} sizes="(min-width: 901px) 560px, 100vw" className={styles.media} priority={k === 0} />
          </button>
        ))}
      </div>
      <span className={styles.badge} aria-hidden="true">
        {photos.length > 1 && `${current + 1} / ${photos.length}`}
        <Icon name="expand" size={16} />
      </span>
      {photos.length > 1 && (
        <div className={styles.arrows}>
          <IconButton icon="arrowNext" label="الصورة السابقة" className={styles.arrow} disabled={current === 0} onClick={() => goTo(current - 1)} />
          <IconButton
            icon="arrow"
            label="الصورة التالية"
            className={styles.arrow}
            disabled={current === photos.length - 1}
            onClick={() => goTo(current + 1)}
          />
        </div>
      )}
      {children}
      <PhotoViewer photos={photos} label={`صور ${title}`} index={viewing} onIndexChange={showInViewer} onClose={() => setViewing(null)} />
    </div>
  )
}
