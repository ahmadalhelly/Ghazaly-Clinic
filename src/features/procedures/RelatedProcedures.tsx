import Link from 'next/link'

import { SectionHead } from '@/components/layout/Section/Section'
import { Icon } from '@/components/ui/Icon'
import { LinkLine } from '@/components/ui/LinkLine/LinkLine'
import { railClass } from '@/components/ui/Rail/Rail'
import type { ProcedureLink } from '@/domain/procedure'

import styles from './RelatedProcedures.module.css'

type Props = { specialty: string; procedures: ProcedureLink[] }

export function RelatedProcedures({ specialty, procedures }: Props) {
  if (procedures.length === 0) return null
  return (
    <section className={`wrap ${styles.related}`} aria-label={`عمليات تانية في ${specialty}`}>
      <SectionHead eyebrow={specialty} title="عمليات قريبة منها" aside={<LinkLine href="/procedures" label="كل العمليات" />} />
      <div className={`${railClass()} ${styles.rail}`}>
        {procedures.map((procedure) => (
          <Link key={procedure.slug} href={`/procedures/${procedure.slug}`} className={`glass ${styles.card}`}>
            <span className={`serif ltr ${styles.term}`}>{procedure.term}</span>
            <span className={styles.title}>
              {procedure.title}
              <Icon name="arrow" size={18} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
