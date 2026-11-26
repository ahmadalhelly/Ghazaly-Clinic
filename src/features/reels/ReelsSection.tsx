'use client'

import { useRef, useState } from 'react'

import { Section, SectionHead } from '@/components/layout/Section/Section'
import { Button } from '@/components/ui/Button/Button'
import { RailDial } from '@/components/ui/Dial/RailDial'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo/Photo'
import { railClass } from '@/components/ui/Rail/Rail'
import { RailArrows } from '@/components/ui/Rail/RailArrows'

import type { Reel } from './load-reels'
import { playReel, ReelSheet } from './ReelSheet'
import styles from './Reels.module.css'

type Props = {
  heading: { eyebrow?: string | null; title?: string | null; text?: string | null } | undefined
  reels: Reel[]
  showSound: boolean
}

// The video itself only loads when a visitor taps a reel, so the page stays light.
export function ReelsSection({ heading, reels, showSound }: Props) {
  const rail = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState<Reel | null>(null)
  if (reels.length === 0) return null

  return (
    <Section id="videos">
      <SectionHead
        eyebrow={heading?.eyebrow}
        title={heading?.title}
        text={heading?.text}
        aside={<RailArrows rail={rail} previousLabel="الفيديو السابق" nextLabel="الفيديو التالي" />}
      />
      <div>
        <div className={`${railClass({ centeredOnPhone: true })} ${styles.rail}`} ref={rail}>
          {reels.map((reel) => (
            <article key={reel.id} className={styles.reel}>
              <Photo picture={reel.poster} zoom={reel.zoom} sizes="(min-width: 721px) 250px, 58vw" className={styles.media} decorative />
              <span className={styles.tag}>{reel.tag}</span>
              <button
                type="button"
                className={styles.play}
                aria-label={`شغّل: ${reel.title}`}
                onClick={() => {
                  playReel(video.current, reel)
                  setPlaying(reel)
                }}
              >
                <span className={styles.orb}>
                  <Icon name="play" size={20} />
                </span>
              </button>
              <div className={styles.foot}>
                <b>{reel.title}</b>
                <Button variant="book" label="احجز" className={styles.book} data-book="" data-book-procedure={reel.specialty} />
              </div>
            </article>
          ))}
        </div>
        <RailDial rail={rail} labels={reels.map((reel) => reel.short)} label="اختار الفيديو" showSound={showSound} layoutKey="reels" />
      </div>
      <ReelSheet reel={playing} video={video} onClose={() => setPlaying(null)} />
    </Section>
  )
}
