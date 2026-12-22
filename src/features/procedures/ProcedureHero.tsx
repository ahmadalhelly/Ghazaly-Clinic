import Link from 'next/link'

import { Button } from '@/components/ui/Button/Button'
import type { Picture } from '@/domain/media'

import type { ProcedureFact } from './procedure-details'
import { ProcedureGallery } from './ProcedureGallery'
import styles from './ProcedureHero.module.css'

type Props = { title: string; term: string; specialty: string; summary: string; photos: Picture[]; facts: ProcedureFact[]; whatsapp: string }

export function ProcedureHero({ title, term, specialty, summary, photos, facts, whatsapp }: Props) {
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
        <ProcedureGallery photos={photos} title={title}>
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
        </ProcedureGallery>
      </div>
    </header>
  )
}
