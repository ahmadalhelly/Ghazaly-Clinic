import styles from './FilterChips.module.css'

export const ALL = 'all'

export type Filter = { key: string; label: string }

type Props = { label: string; filters: Filter[]; active: string; onPick: (key: string) => void }

export function FilterChips({ label, filters, active, onPick }: Props) {
  if (filters.length < 2) return null
  return (
    <div className={styles.chips} role="group" aria-label={label}>
      {[{ key: ALL, label: 'الكل' }, ...filters].map((filter) => (
        <button key={filter.key} type="button" className={styles.chip} aria-pressed={active === filter.key} onClick={() => onPick(filter.key)}>
          {filter.label}
        </button>
      ))}
    </div>
  )
}
