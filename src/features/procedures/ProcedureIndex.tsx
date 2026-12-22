import Link from 'next/link'

import { Icon } from '@/components/ui/Icon'
import { Photo } from '@/components/ui/Photo/Photo'
import { railClass } from '@/components/ui/Rail/Rail'
import type { Specialty } from '@/domain/procedure'

import styles from './ProcedureIndex.module.css'

type Props = { title: string; specialties: Specialty[] }

export function ProcedureIndex({ title, specialties }: Props) {
  return (
    <div className={`wrap ${styles.page}`}>
      <h1>{title}</h1>
      <div className={`${railClass({ centeredOnPhone: true })} ${styles.grid}`}>
        {specialties
          .filter((specialty) => specialty.procedures.length > 0)
          .map((specialty) => (
            <section key={specialty.id} className={`glass ${styles.card}`} aria-labelledby={`specialty-${specialty.id}`}>
              <div className={styles.photo}>
                <Photo
                  picture={specialty.photo}
                  sizes="(min-width: 1001px) 400px, (min-width: 721px) 45vw, 84vw"
                  className={styles.media}
                  decorative
                />
                <h2 id={`specialty-${specialty.id}`}>{specialty.name}</h2>
              </div>
              <ul>
                {specialty.procedures.map((procedure) => (
                  <li key={procedure.slug}>
                    <Link href={`/procedures/${procedure.slug}`}>
                      <span>{procedure.title}</span>
                      {procedure.term && <span className={`serif ltr ${styles.term}`}>{procedure.term}</span>}
                      <Icon name="arrow" size={16} />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </div>
    </div>
  )
}
