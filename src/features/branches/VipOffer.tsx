import { Button } from '@/components/ui/Button/Button'

import type { Vip } from './vip-offer'
import styles from './VipOffer.module.css'

export function VipOffer({ vip }: { vip: Vip }) {
  return (
    <div className={`glass ${styles.vip}`}>
      <div className={styles.copy}>
        <b>{vip.title}</b>
        <p>{vip.text}</p>
      </div>
      <Button variant="glass" href={vip.href} label={vip.ctaLabel} />
    </div>
  )
}
