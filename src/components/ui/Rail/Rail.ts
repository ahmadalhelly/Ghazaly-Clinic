import styles from './Rail.module.css'

export function railClass(options: { centeredOnPhone?: boolean } = {}): string {
  return [styles.rail, options.centeredOnPhone && styles.centered].filter(Boolean).join(' ')
}
