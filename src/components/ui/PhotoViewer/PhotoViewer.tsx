'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef } from 'react'

import type { Picture } from '@/domain/media'

import { IconButton } from '../IconButton/IconButton'
import styles from './PhotoViewer.module.css'
import { usePhotoGestures } from './usePhotoGestures'

type Props = {
  photos: Picture[]
  label: string
  /** The photo on screen, or null while the viewer is closed. */
  index: number | null
  onIndexChange: (index: number) => void
  onClose: () => void
}

export function PhotoViewer({ photos, label, index, onIndexChange, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const isOpen = index !== null
  const current = index ?? 0
  const close = useCallback(() => dialog.current?.close(), [])
  usePhotoGestures({ stage, track, active: isOpen, index: current, photos, onIndexChange, onClose: close })

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (isOpen && !el.open) el.showModal()
    else if (!isOpen && el.open) el.close()
  }, [isOpen])

  const step = (by: 1 | -1) => {
    const next = current + by
    if (next >= 0 && next < photos.length) onIndexChange(next)
  }

  return (
    <dialog
      ref={dialog}
      dir="rtl"
      className={styles.viewer}
      aria-label={label}
      onClose={onClose}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') step(1)
        if (event.key === 'ArrowRight') step(-1)
      }}
    >
      {isOpen && (
        <>
          <div ref={stage} className={styles.stage}>
            <div ref={track} className={styles.track}>
              {photos.map((photo, k) => (
                <div key={photo.src} className={styles.slide} aria-hidden={k !== current}>
                  <div className={styles.photo}>
                    {Math.abs(k - current) <= 1 && (
                      <Image
                        src={photo.src}
                        alt={photo.alt}
                        fill
                        sizes="(min-width: 901px) 100vw, 200vw"
                        className={styles.image}
                        draggable={false}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className={styles.top}>
            <IconButton icon="close" label="إغلاق" className={styles.button} onClick={close} autoFocus />
            {photos.length > 1 && (
              <span className={styles.count} role="status" aria-label={`صورة ${current + 1} من ${photos.length}`}>
                {current + 1} / {photos.length}
              </span>
            )}
          </div>
          {photos.length > 1 && (
            <>
              <IconButton
                icon="arrowNext"
                label="الصورة السابقة"
                className={`${styles.button} ${styles.previous}`}
                disabled={current === 0}
                onClick={() => step(-1)}
              />
              <IconButton
                icon="arrow"
                label="الصورة التالية"
                className={`${styles.button} ${styles.next}`}
                disabled={current === photos.length - 1}
                onClick={() => step(1)}
              />
              <div className={styles.thumbs}>
                {photos.map((photo, k) => (
                  <button
                    key={photo.src}
                    type="button"
                    className={styles.thumb}
                    aria-label={`صورة ${k + 1}`}
                    aria-current={k === current}
                    onClick={() => onIndexChange(k)}
                  >
                    <Image src={photo.src} alt="" fill sizes="56px" />
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </dialog>
  )
}
