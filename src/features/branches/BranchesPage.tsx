import { Button } from '@/components/ui/Button/Button'
import { Photo } from '@/components/ui/Photo/Photo'
import { railClass } from '@/components/ui/Rail/Rail'
import type { Branch } from '@/domain/branch'

import styles from './BranchesPage.module.css'
import type { Vip } from './vip-offer'
import { VipOffer } from './VipOffer'

type Props = { title: string; branches: Branch[]; vip: Vip | null }

function detailsOf(branch: Branch): { label: string; value: string }[] {
  return [
    { label: 'الأيام', value: branch.daysLabel },
    { label: 'الساعات', value: branch.hours },
    { label: 'سعر الكشف', value: branch.consultationFee === null ? '' : `${branch.consultationFee.toLocaleString('en-US')} جنيه` },
    { label: 'أقرب ميعاد', value: branch.openDates[0]?.label ?? 'كلمنا على واتساب' },
  ].filter(({ value }) => value)
}

export function BranchesPage({ title, branches, vip }: Props) {
  return (
    <div className={`wrap ${styles.page}`}>
      <h1>{title}</h1>
      <div className={`${railClass({ centeredOnPhone: true })} ${styles.grid}`}>
        {branches.map((branch) => (
          <article key={branch.id} id={branch.id} className={`glass ${styles.card}`}>
            <div className={styles.photo}>
              <Photo picture={branch.photo} sizes="(min-width: 901px) 400px, 84vw" className={styles.media} />
              <h2>{branch.name}</h2>
            </div>
            <div className={styles.copy}>
              <p>{branch.address || branch.place}</p>
              <dl>
                {detailsOf(branch).map((detail) => (
                  <div key={detail.label}>
                    <dt>{detail.label}</dt>
                    <dd>{detail.value}</dd>
                  </div>
                ))}
              </dl>
              <div className={styles.actions}>
                <Button variant="book" label="احجز هنا" data-book="" data-book-branch={branch.id} />
                {branch.mapUrl && <Button variant="glass" href={branch.mapUrl} label="الاتجاهات" />}
              </div>
            </div>
          </article>
        ))}
      </div>
      {vip && <VipOffer vip={vip} />}
    </div>
  )
}
