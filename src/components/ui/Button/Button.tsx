import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'

import styles from './Button.module.css'

type Variant = 'book' | 'ink' | 'glass'

type Common = { variant: Variant; small?: boolean; label: string; icon?: ReactNode; className?: string }

type AsButton = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & { href?: undefined }
type AsLink = Common & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children'> & { href: string }

function classes({ variant, small, className }: Common): string {
  return [styles.btn, styles[variant], variant === 'glass' && 'glass', small && styles.small, className].filter(Boolean).join(' ')
}

// The label is drawn twice so hover can roll the copy up from below (Lanserhof motion).
function Label({ label, icon }: Pick<Common, 'label' | 'icon'>) {
  return (
    <>
      <span className={styles.roll}>
        <span data-t={label}>{label}</span>
      </span>
      {icon}
    </>
  )
}

export function Button(props: AsButton | AsLink) {
  if (props.href !== undefined) {
    const { variant, small, label, icon, className, ...rest } = props
    const external = /^https?:/.test(props.href)
    return (
      <a {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest} className={classes({ variant, small, label, className })}>
        <Label label={label} icon={icon} />
      </a>
    )
  }
  const { variant, small, label, icon, className, type = 'button', ...rest } = props
  return (
    <button type={type} {...rest} className={classes({ variant, small, label, className })}>
      <Label label={label} icon={icon} />
    </button>
  )
}
