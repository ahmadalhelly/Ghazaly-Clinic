import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo/Photo'

import type { Reel } from './load-reels'
import styles from './Reels.module.css'

// A compact rail for reels placed inside a specialty's details; links open on the platform itself.
export function ReelStrip({ reels }: { reels: Reel[] }) {
  if (reels.length === 0) return null
  return (
    <div className={styles.strip} aria-label="فيديوهات عن التخصص ده">
      {reels.map((reel) =>
        reel.video?.kind === 'file' ? (
          <video key={reel.id} className={styles.stripItem} controls playsInline preload="none" poster={reel.poster.src} aria-label={reel.title}>
            <source src={reel.video.src} type={reel.video.type} />
          </video>
        ) : (
          <a
            key={reel.id}
            className={styles.stripItem}
            href={reel.video?.kind === 'link' ? reel.video.href : '#videos'}
            target={reel.video?.kind === 'link' ? '_blank' : undefined}
            rel="noopener noreferrer"
            aria-label={reel.video?.kind === 'link' ? `${reel.title} على ${reel.video.platform}` : reel.title}
          >
            <Photo picture={reel.poster} zoom={reel.zoom} sizes="120px" className={styles.media} decorative />
            <span className={styles.stripPlay}>
              <Icon name="play" size={14} />
            </span>
            <b>{reel.short}</b>
          </a>
        ),
      )}
    </div>
  )
}
