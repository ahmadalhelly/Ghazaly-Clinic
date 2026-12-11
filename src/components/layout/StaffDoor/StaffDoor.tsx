import { Icon } from '@/components/ui/Icon'

import styles from './StaffDoor.module.css'

export function StaffDoor() {
  return (
    <a className={`glass ${styles.door}`} href="/admin" aria-label="لوحة التحكم" title="لوحة التحكم">
      <Icon name="panel" size={20} />
    </a>
  )
}
