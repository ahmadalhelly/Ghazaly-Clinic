'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/Button/Button'
import { Icon } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet/Sheet'
import type { Specialty } from '@/domain/procedure'

import styles from './Specialties.module.css'

type Props = { specialty: Specialty | null; whatsapp: string; extra?: ReactNode; onClose: () => void }

export function ProcedureSheet({ specialty, whatsapp, extra, onClose }: Props) {
  const question = specialty ? `السلام عليكم، حابب أستفسر عن ${specialty.name}` : ''
  return (
    <Sheet
      open={specialty !== null}
      onClose={onClose}
      labelledBy="pcTitle"
      heading={
        <div>
          <span className={`serif ltr ${styles.sheetTerm}`}>{specialty?.term}</span>
          <h2 id="pcTitle">{specialty?.name}</h2>
        </div>
      }
    >
      <ul className={styles.procList}>
        {specialty?.procedures.map((procedure) => (
          <li key={procedure.slug}>
            <Link href={`/procedures/${procedure.slug}`}>
              <span>{procedure.title}</span>
              <span className="ltr">{procedure.term}</span>
              <Icon name="arrow" size={16} />
            </Link>
          </li>
        ))}
      </ul>
      {extra}
      <p className={styles.hint}>التكلفة بتتحدد بعد الكشف حسب كل حالة، والدكتور بيشرح الخطة كاملة قبل أي قرار.</p>
      <div className={styles.stack}>
        <Button variant="book" label="احجز كشف" data-book="" data-book-procedure={specialty?.name} />
        <Button variant="glass" href={`https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(question)}`} label="اسأل على واتساب" />
      </div>
    </Sheet>
  )
}
