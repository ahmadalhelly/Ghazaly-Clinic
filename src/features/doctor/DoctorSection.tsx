import type { ReactNode } from 'react'

import { Eyebrow, Section, sectionStyles } from '@/components/layout/Section/Section'
import { LinkLine } from '@/components/ui/LinkLine/LinkLine'
import { Photo } from '@/components/ui/Photo/Photo'
import type { Picture } from '@/domain/media'

import styles from './Doctor.module.css'

type Props = {
  photo: Picture
  name: string
  role: string
  eyebrow: string
  title: string
  text: string
  quote: string
  facts: { label: string; value: string }[]
  slogan: string
  hasPage: boolean
  videos?: ReactNode
}

export function DoctorSection({ photo, name, role, eyebrow, title, text, quote, facts, slogan, hasPage, videos }: Props) {
  return (
    <Section id="doctor" className={styles.section}>
      <div className={styles.grid}>
        <div className={styles.photo}>
          <Photo picture={photo} sizes="(min-width: 901px) 460px, 340px" className={styles.media} />
          <div className={`glass-strong ${styles.tag}`}>
            <span>
              <b>{name}</b>
              <small>{role}</small>
            </span>
            {slogan && <span className={`serif ltr ${styles.slogan}`}>{slogan}</span>}
          </div>
        </div>
        <div className={styles.copy}>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          {title && <h2 className={sectionStyles.title}>{title}</h2>}
          {text && <p className={sectionStyles.lede}>{text}</p>}
          {quote && <blockquote>{quote}</blockquote>}
          {facts.length > 0 && (
            <dl className={styles.facts}>
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {videos}
          {hasPage && <LinkLine href="/doctor" label="السيرة الكاملة" className={styles.more} />}
        </div>
      </div>
    </Section>
  )
}
