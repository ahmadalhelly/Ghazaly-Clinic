'use client'

import type { Branch } from '@/domain/branch'

import styles from './Booking.module.css'
import { useBooking } from './BookingProvider'

// The design uses one word per branch on the picker («التجمع», not «التجمع الخامس»).
export const shortName = (branch: Branch) => branch.name.split(' ')[0] ?? branch.name

export function BranchSegment({ labelledBy, label }: { labelledBy?: string; label?: string }) {
  const { branches, branch, selectBranch } = useBooking()
  return (
    <div className={styles.segment} role="group" aria-labelledby={labelledBy} aria-label={label}>
      {branches.map((entry) => (
        <button key={entry.id} type="button" className={styles.pick} aria-pressed={entry.id === branch?.id} onClick={() => selectBranch(entry.id)}>
          {shortName(entry)}
        </button>
      ))}
    </div>
  )
}
