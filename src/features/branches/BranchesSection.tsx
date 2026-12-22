import { Section, SectionHead } from '@/components/layout/Section/Section'
import { Button } from '@/components/ui/Button/Button'
import { LinkLine } from '@/components/ui/LinkLine/LinkLine'
import { Photo } from '@/components/ui/Photo/Photo'
import { railClass } from '@/components/ui/Rail/Rail'
import type { Branch } from '@/domain/branch'

import styles from './Branches.module.css'
import type { Vip } from './vip-offer'
import { VipOffer } from './VipOffer'

type Props = { heading: { eyebrow?: string | null; title?: string | null } | undefined; branches: Branch[]; vip: Vip | null }

export function BranchesSection({ heading, branches, vip }: Props) {
  return (
    <Section id="branches">
      <SectionHead eyebrow={heading?.eyebrow} title={heading?.title} aside={<LinkLine href="/branches" label="كل تفاصيل الفروع" />} />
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
        {vip && <VipOffer vip={vip} />}
      </div>
    </Section>
  )
}
