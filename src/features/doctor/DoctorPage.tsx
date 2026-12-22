import type { ReactNode } from 'react'

import { Button } from '@/components/ui/Button/Button'
import { PhotoGallery } from '@/components/ui/PhotoGallery/PhotoGallery'
import { Trail } from '@/components/ui/Trail/Trail'

import type { DoctorProfile } from './doctor-profile'
import styles from './DoctorPage.module.css'

type Props = { profile: DoctorProfile; role: string; whatsapp: string; videos?: ReactNode }

export function DoctorPage({ profile, role, whatsapp, videos }: Props) {
  const { name, text, quote, photos, facts, story, career } = profile
  const hasStory = story.length > 0 || quote !== '' || Boolean(videos)
  return (
    <>
      <header className={styles.hero}>
        <span className={styles.glow} aria-hidden="true" />
        <div className={`wrap ${styles.heroGrid}`}>
          <div className={styles.copy}>
            <Trail steps={[{ label: 'عن الدكتور' }]} />
            <div className={styles.name}>
              <h1>{name}</h1>
              {role && <p className={styles.role}>{role}</p>}
            </div>
            {text && <p className={styles.text}>{text}</p>}
            <div className={styles.actions}>
              <Button variant="book" label="احجز كشف" data-book="" />
              <Button variant="glass" href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`} label="كلمنا على واتساب" />
            </div>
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
          </div>
          <div className={styles.photo}>
            <PhotoGallery photos={photos} title={name} />
          </div>
        </div>
      </header>
      {(hasStory || career.length > 0) && (
        <section className={`wrap ${styles.story}`} data-split={hasStory && career.length > 0 ? '' : undefined} aria-label="السيرة">
          {hasStory && (
            <div className={styles.words}>
              {story.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {quote && <blockquote>{quote}</blockquote>}
              {videos}
            </div>
          )}
          {career.length > 0 && (
            <div className={styles.career}>
              <h2>المسيرة والمؤهلات</h2>
              <ol>
                {career.map((step) => (
                  <li key={step.id}>
                    {step.period && <span className={styles.period}>{step.period}</span>}
                    <b>{step.title}</b>
                    {step.place && <span className={styles.place}>{step.place}</span>}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      )}
    </>
  )
}
