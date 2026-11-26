import type { ButtonHTMLAttributes } from 'react'

import { Icon, type IconName } from '../Icon'
import styles from './IconButton.module.css'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { icon: IconName; label: string; iconSize?: number; stroke?: number }

export function IconButton({ icon, label, iconSize = 18, stroke, className, type = 'button', ...rest }: Props) {
  return (
    <button type={type} aria-label={label} className={[styles.button, className].filter(Boolean).join(' ')} {...rest}>
      <Icon name={icon} size={iconSize} stroke={stroke} />
    </button>
  )
}
