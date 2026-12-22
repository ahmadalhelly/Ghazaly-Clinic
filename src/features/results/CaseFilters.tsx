import type { CaseFilter } from './load-cases'
import styles from './Results.module.css'

export const ALL_CASES = 'all'

type Props = { filters: CaseFilter[]; active: string; onPick: (key: string) => void }

export function CaseFilters({ filters, active, onPick }: Props) {
  if (filters.length < 2) return null
  return (
    <div className={styles.chips} role="group" aria-label="تصفية النتائج">
      {[{ key: ALL_CASES, label: 'الكل' }, ...filters].map((filter) => (
        <button key={filter.key} type="button" className={styles.chip} aria-pressed={active === filter.key} onClick={() => onPick(filter.key)}>
          {filter.label}
        </button>
      ))}
    </div>
  )
}
