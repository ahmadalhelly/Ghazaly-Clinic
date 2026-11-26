import type { CSSProperties, ReactNode } from 'react'

import styles from './Section.module.css'

type Glow = { tone: 'warm' | 'deep'; size: number; style: CSSProperties }

type Props = {
  id?: string
  label?: string
  glows?: Glow[]
  /** Space between the heading and the content; the design varies it per section. */
  gap?: string
  className?: string
  children: ReactNode
}

// One full screen per section on large displays; soft colour glows sit behind the content.
export function Section({ id, label, glows = [], gap, className, children }: Props) {
  return (
    <section id={id} aria-label={label} className={[styles.screen, className].filter(Boolean).join(' ')}>
      {glows.map((glow, k) => (
        <span
          key={k}
          aria-hidden="true"
          className={`${styles.glow} ${glow.tone === 'warm' ? styles.warm : styles.deep}`}
          style={{ inlineSize: glow.size, blockSize: glow.size, ...glow.style }}
        />
      ))}
      <div className={`wrap ${styles.inner}`} style={gap ? ({ '--section-gap': gap } as CSSProperties) : undefined}>
        {children}
      </div>
    </section>
  )
}

type HeadProps = { eyebrow?: string | null; title?: string | null; text?: string | null; aside?: ReactNode }

export function SectionHead({ eyebrow, title, text, aside }: HeadProps) {
  return (
    <div className={styles.head}>
      <div>
        {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
        {title && <h2 className={styles.title}>{title}</h2>}
        {text && <p className={styles.lede}>{text}</p>}
      </div>
      {aside}
    </div>
  )
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <span className={styles.eyebrow}>{children}</span>
}

export const sectionStyles = styles
