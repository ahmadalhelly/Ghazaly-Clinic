import Link from 'next/link'

import styles from './Trail.module.css'

type Props = { steps: { label: string; href?: string }[] }

export function Trail({ steps }: Props) {
  return (
    <nav aria-label="مكانك في الموقع">
      <ol className={styles.trail}>
        <li>
          <Link href="/">الرئيسية</Link>
        </li>
        {steps.map(({ label, href }) => (
          <li key={label}>{href ? <Link href={href}>{label}</Link> : label}</li>
        ))}
      </ol>
    </nav>
  )
}
