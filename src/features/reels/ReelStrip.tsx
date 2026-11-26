'use client'

import { useRef, useState } from 'react'

import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo/Photo'

import type { Reel } from './load-reels'
import { playReel, ReelSheet } from './ReelSheet'
import styles from './Reels.module.css'

type Props = { reels: Reel[]; title?: string }

// A compact rail of reels for other sections; each one opens the same full-screen player as the videos section.
export function ReelStrip({ reels, title }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState<Reel | null>(null)
  if (reels.length === 0) return null
  return (
    <div className={styles.stripWrap}>
      {title && <h3 className={styles.stripTitle}>{title}</h3>}
      <div className={styles.strip}>
        {reels.map((reel) => (
          <button
            key={reel.id}
            type="button"
            className={styles.stripItem}
            aria-label={`شغّل: ${reel.title}`}
            onClick={() => {
              playReel(video.current, reel)
              setPlaying(reel)
            }}
          >
            <Photo picture={reel.poster} zoom={reel.zoom} sizes="150px" className={styles.media} decorative />
            <span className={styles.stripPlay}>
              <Icon name="play" size={14} />
            </span>
            <b>{reel.short}</b>
          </button>
        ))}
      </div>
      <ReelSheet reel={playing} video={video} onClose={() => setPlaying(null)} />
    </div>
  )
}
