import type { CSSProperties, ReactNode } from 'react'

import { Eyebrow, Section } from '@/components/layout/Section/Section'
import { Button } from '@/components/ui/Button/Button'
import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo/Photo'
import type { Picture } from '@/domain/media'

import { Counter } from './Counter'
import styles from './Hero.module.css'

type Stat = { value: number; suffix: string; label: string }

type Props = {
  eyebrow: string
  title: string
  slogan: string
  text: string
  bookLabel: string
  noorLabel: string | null
  stats: Stat[]
  photo: Picture
  motion: boolean
  bookingCard: ReactNode
}

// Each word of the headline surfaces from a blur in turn; screen readers get the sentence once.
function Headline({ title, motion }: { title: string; motion: boolean }) {
  if (!motion) return <h1>{title}</h1>
  const words = title.trim().split(/\s+/)
  return (
    <h1 aria-label={title}>
      {words.map((word, i) => (
        <span key={i} aria-hidden="true">
          <span className={styles.word} style={{ '--i': i } as CSSProperties}>
            {word}
          </span>
          {i < words.length - 1 && ' '}
        </span>
      ))}
    </h1>
  )
}

// The frame is 4:5; a wider picture is cropped from its height, so it is fetched wider than the frame.
function photoSizes(photo: Picture): string {
  const widen = Math.max(1, photo.width / photo.height / (4 / 5))
  return `(min-width: 901px) ${Math.round(520 * widen)}px, ${Math.round(380 * widen)}px`
}

export function HeroSection({ eyebrow, title, slogan, text, bookLabel, noorLabel, stats, photo, motion, bookingCard }: Props) {
  return (
    <Section
      id="top"
      className={styles.hero}
      glows={[
        { tone: 'warm', size: 780, style: { insetBlockStart: -240, insetInlineEnd: -220 } },
        { tone: 'deep', size: 620, style: { insetBlockStart: 300, insetInlineStart: -280 } },
      ]}
    >
      <div className={styles.grid}>
        <div className={styles.copy}>
          {eyebrow && (
            <span className={styles.fade} style={{ animationDelay: '.1s' }}>
              <Eyebrow>{eyebrow}</Eyebrow>
            </span>
          )}
          <Headline title={title} motion={motion} />
          {slogan && <p className={`serif ltr ${styles.tagline} ${styles.fade}`}>{slogan}</p>}
          {text && <p className={`${styles.lede} ${styles.fade}`}>{text}</p>}
          <div className={`${styles.ctas} ${styles.fade}`}>
            <Button variant="book" label={bookLabel} icon={<Icon name="arrow" />} data-book="" />
            {noorLabel && <Button variant="glass" label={noorLabel} data-noor="" />}
          </div>
          {stats.length > 0 && (
            <dl className={`${styles.stats} ${styles.fade}`} aria-label="العيادة بالأرقام">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt>{stat.label}</dt>
                  <dd>
                    <Counter value={stat.value} />
                    {stat.suffix}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className={`${styles.photo} ${styles.fade}`} style={{ animationDelay: '.4s' }}>
          <span className={styles.outline} aria-hidden="true" />
          <div className={styles.frame}>
            <Photo picture={photo} sizes={photoSizes(photo)} className={styles.media} priority />
            {bookingCard}
          </div>
        </div>
      </div>
    </Section>
  )
}
