import type { ButtonHTMLAttributes, ReactNode } from 'react'

import { Icon, type IconName } from '../Icon'
import styles from './IconButton.module.css'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  icon: IconName
  label: string
  iconSize?: number
  stroke?: number
  /** Drawn instead of `icon`, for a button whose glyph changes with the theme. */
  glyph?: ReactNode
}

export function IconButton({ icon, label, iconSize = 18, stroke, glyph, className, type = 'button', ...rest }: Props) {
  return (
    <button type={type} aria-label={label} className={[styles.button, className].filter(Boolean).join(' ')} {...rest}>
      {glyph ?? <Icon name={icon} size={iconSize} stroke={stroke} />}
    </button>
  )
}
