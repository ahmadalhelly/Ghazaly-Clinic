import { Section, SectionHead } from '@/components/layout/Section/Section'
import { Button } from '@/components/ui/Button/Button'
import { Photo } from '@/components/ui/Photo/Photo'
import { railClass } from '@/components/ui/Rail/Rail'
import type { Branch } from '@/domain/branch'

import styles from './Branches.module.css'

type Vip = { title: string; text: string; ctaLabel: string; href: string } | null

type Props = { heading: { eyebrow?: string | null; title?: string | null } | undefined; branches: Branch[]; vip: Vip }

export function BranchesSection({ heading, branches, vip }: Props) {
  return (
    <Section id="branches">
      <SectionHead eyebrow={heading?.eyebrow} title={heading?.title} />
      <div>
        <div className={`${railClass()} ${styles.rail}`}>
          {branches.map((branch) => (
            <article key={branch.id} className={styles.branch}>
              <Photo picture={branch.photo} sizes="(min-width: 901px) 400px, 78vw" className={styles.media} />
              <span className={`ltr ${styles.place}`}>{branch.term}</span>
              <div className={`glass-strong ${styles.bar}`}>
                <h3>{branch.name}</h3>
                <div className={styles.when}>
                  <span>{branch.daysLabel}</span>
                  <span>{branch.hours}</span>
                </div>
                <div className={styles.more}>
                  <div>
                    <p>{branch.address}</p>
                    <div className={styles.actions}>
                      <Button variant="book" small label="احجز هنا" data-book="" data-book-branch={branch.id} />
                      {branch.mapUrl && <Button variant="glass" small href={branch.mapUrl} label="الاتجاهات" />}
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
        {vip && (
          <div className={`glass ${styles.vip}`}>
            <div className={styles.vipCopy}>
              <b>{vip.title}</b>
              <p>{vip.text}</p>
            </div>
            <Button variant="glass" href={vip.href} label={vip.ctaLabel} />
          </div>
        )}
      </div>
    </Section>
  )
}
