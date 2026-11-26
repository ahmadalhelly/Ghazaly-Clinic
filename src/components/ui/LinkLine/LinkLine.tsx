import type { AnchorHTMLAttributes } from 'react'

import { Icon } from '../Icon'
import styles from './LinkLine.module.css'

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children'> & { label: string }

export function LinkLine({ label, className, ...rest }: Props) {
  return (
    <a className={[styles.link, className].filter(Boolean).join(' ')} {...rest}>
      {label}
      <Icon name="arrow" size={16} />
    </a>
  )
}
