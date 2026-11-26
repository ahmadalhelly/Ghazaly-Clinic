'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/Button/Button'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo/Photo'
import { Sheet } from '@/components/ui/Sheet/Sheet'

import type { Reel } from './load-reels'
import styles from './Reels.module.css'

type Props = { reel: Reel | null; onClose: () => void }

export function ReelSheet({ reel, onClose }: Props) {
  const [failedId, setFailedId] = useState<number | null>(null)
  const failed = reel !== null && failedId === reel.id
  const video =
    failed && reel.video?.kind === 'file' && reel.video.fallback ? { kind: 'link' as const, ...reel.video.fallback } : (reel?.video ?? null)
  return (
    <Sheet open={reel !== null} onClose={onClose} labelledBy="rlTitle" heading={<h2 id="rlTitle">{reel?.title}</h2>}>
      <div className={styles.player}>
        {reel && video?.kind === 'file' ? (
          <video className={styles.video} controls playsInline autoPlay preload="none" poster={reel.poster.src}>
            <source src={video.src} type={video.type} onError={() => setFailedId(reel.id)} />
          </video>
        ) : (
          reel && (
            <>
              <Photo
                picture={reel.poster}
                zoom={reel.zoom}
                sizes="(min-width: 721px) 300px, 60vw"
                className={`${styles.media} ${styles.dim}`}
                decorative
              />
              <span className={styles.badge}>
                <Icon name="video" size={22} stroke={1.3} />
              </span>
              {video?.kind === 'link' ? (
                <div className={styles.playerNote}>
                  <Button variant="glass" small href={video.href} label={`شوفه على ${video.platform}`} />
                </div>
              ) : (
                <p className={styles.playerNote}>الفيديو ده هيتضاف قريب على الموقع. لحد ده تقدر تشوف فيديوهات الدكتور على حساباتنا.</p>
              )}
            </>
          )
        )}
      </div>
      <Button variant="book" label="احجز استشارة عن العملية دي" data-book="" data-book-procedure={reel?.specialty ?? ''} />
    </Sheet>
  )
}
