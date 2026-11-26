'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

import { Button } from '@/components/ui/Button/Button'
import { Icon } from '@/components/ui/Icon'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import { Photo } from '@/components/ui/Photo/Photo'
import { useSwipeDown } from '@/components/ui/Sheet/useSwipeDown'

import type { Reel } from './load-reels'
import styles from './Reels.module.css'

type Props = { reel: Reel | null; video: RefObject<HTMLVideoElement | null>; onClose: () => void }

// Called from the tap itself: browsers only allow sound when playback starts inside the visitor's gesture.
export function playReel(video: HTMLVideoElement | null, reel: Reel) {
  if (!video || reel.video?.kind !== 'file') return
  video.src = reel.video.src
  video.muted = false
  video.play().catch(() => {
    video.muted = true
    video.play().catch(() => undefined)
  })
}

function stop(video: HTMLVideoElement | null) {
  if (!video?.getAttribute('src')) return
  video.pause()
  video.removeAttribute('src')
  video.load()
}

export function ReelSheet({ reel, video, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const screen = useRef<HTMLDivElement>(null)
  const [failedId, setFailedId] = useState<number | null>(null)
  const close = useCallback(() => dialog.current?.close(), [])
  useSwipeDown(screen, close)

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (reel && !el.open) {
      el.showModal()
    } else if (!reel && el.open) {
      el.close()
    }
  }, [reel])

  const source = reel?.video ?? null
  const playable = source?.kind === 'file' && failedId !== reel?.id
  const link = source?.kind === 'link' ? source : source?.kind === 'file' && !playable ? source.fallback : undefined

  return (
    <dialog
      ref={dialog}
      dir="rtl"
      className={styles.viewer}
      aria-labelledby="rlTitle"
      onClose={() => {
        stop(video.current)
        onClose()
      }}
    >
      <div ref={screen} className={styles.screen}>
        <div className={styles.screenHead}>
          <h2 id="rlTitle">{reel?.title}</h2>
          <IconButton icon="close" label="إغلاق" iconSize={16} stroke={1.6} onClick={close} className={styles.screenClose} />
        </div>
        <div className={styles.screenMedia}>
          <video
            ref={video}
            className={styles.screenVideo}
            hidden={!playable}
            controls
            playsInline
            loop
            poster={reel?.poster.src}
            onError={(event) => {
              if (reel && event.currentTarget.getAttribute('src')) setFailedId(reel.id)
            }}
          />
          {reel && !playable && (
            <>
              <Photo picture={reel.poster} zoom={reel.zoom} sizes="100vw" className={`${styles.media} ${styles.dim}`} decorative />
              <span className={styles.badge}>
                <Icon name="video" size={22} stroke={1.3} />
              </span>
              {link ? (
                <div className={styles.playerNote}>
                  <Button variant="glass" small href={link.href} label={`شوفه على ${link.platform}`} />
                </div>
              ) : (
                <p className={styles.playerNote}>الفيديو ده هيتضاف قريب على الموقع. لحد ده تقدر تشوف فيديوهات الدكتور على حساباتنا.</p>
              )}
            </>
          )}
        </div>
        <Button variant="book" label="احجز استشارة عن العملية دي" data-book="" data-book-procedure={reel?.specialty ?? ''} />
      </div>
    </dialog>
  )
}
