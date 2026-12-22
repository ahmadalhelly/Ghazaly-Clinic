import { Button } from '@/components/ui/Button/Button'
import { Icon } from '@/components/ui/Icon'

import styles from './Results.module.css'

type Props = { text: string; skipTo: string; onAgree: () => void }

export function ResultsGate({ text, skipTo, onAgree }: Props) {
  return (
    <div className={styles.gate}>
      <div className={`glass-strong ${styles.gateCard}`}>
        <Icon name="eyeOff" size={30} stroke={1.3} />
        <h3>الصور مخفية احتراماً للخصوصية</h3>
        <p>{text}</p>
        <div className={styles.gateActions}>
          <Button variant="ink" label="أوافق، اعرض النتائج" onClick={onAgree} />
          <Button variant="glass" href={skipTo} label="تخطي" />
        </div>
      </div>
    </div>
  )
}
