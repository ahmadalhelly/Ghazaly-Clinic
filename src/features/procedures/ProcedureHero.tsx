import { Button } from '@/components/ui/Button/Button'
import { PhotoGallery } from '@/components/ui/PhotoGallery/PhotoGallery'
import { Trail } from '@/components/ui/Trail/Trail'
import type { Picture } from '@/domain/media'

import type { ProcedureFact } from './procedure-details'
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
          <Trail steps={[{ label: 'العمليات', href: '/procedures' }, { label: specialty }]} />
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
        <PhotoGallery photos={photos} title={title}>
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
        </PhotoGallery>
      </div>
    </header>
  )
}
