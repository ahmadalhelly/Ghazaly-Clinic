import Link from 'next/link'

import { Button } from '@/components/ui/Button/Button'
import { Photo } from '@/components/ui/Photo/Photo'
import type { Picture } from '@/domain/media'

import type { ProcedureFact } from './procedure-details'
import styles from './ProcedureHero.module.css'

type Props = { title: string; term: string; specialty: string; summary: string; photo: Picture; facts: ProcedureFact[]; whatsapp: string }

export function ProcedureHero({ title, term, specialty, summary, photo, facts, whatsapp }: Props) {
  // Some titles only make sense beside their specialty, like «الوجه» under «حقن الدهون الذاتية».
  const fullName = `${title} (${specialty})`
  const question = `السلام عليكم، حابب أستفسر عن ${fullName}`
  return (
    <header className={styles.hero}>
      <span className={styles.glow} aria-hidden="true" />
      <div className={`wrap ${styles.grid}`}>
        <div className={styles.copy}>
          <nav aria-label="مكانك في الموقع">
            <ol className={styles.trail}>
              <li>
                <Link href="/">الرئيسية</Link>
              </li>
              <li>
                <Link href="/procedures">العمليات</Link>
              </li>
              <li>{specialty}</li>
            </ol>
          </nav>
          <div className={styles.name}>
            {term && <span className={`serif ltr ${styles.term}`}>{term}</span>}
            <h1>{title}</h1>
          </div>
          {summary && <p>{summary}</p>}
          <div className={styles.actions}>
            <Button variant="book" label="احجز كشف" data-book="" data-book-procedure={fullName} />
            <Button
              variant="glass"
              href={`https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(question)}`}
              label="اسأل على واتساب"
            />
          </div>
        </div>
        <div className={styles.photo}>
          <Photo picture={photo} sizes="(min-width: 901px) 560px, 100vw" className={styles.media} priority decorative />
          {facts.length > 0 && (
            <dl className={`glass-strong ${styles.facts}`}>
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </header>
  )
}
