import { describe, expect, it } from 'vitest'

import { nearestOpenDay, recoveryWindow } from '@/features/booking/draft-recovery'
import { describeDate } from '@/features/booking/schedule-text'

const branches = [
  { id: 'tanta' as const, openDates: ['2026-12-27', '2026-12-30'].map(describeDate) },
  { id: 'tagamoa' as const, openDates: ['2026-12-29'].map(describeDate) },
  { id: 'online' as const, openDates: [] },
]

describe('recoveryWindow', () => {
  it('covers one day that ends at the delay', () => {
    expect(recoveryWindow(Date.parse('2026-12-22T12:00:00Z'), 60)).toEqual({ from: '2026-12-21T11:00:00.000Z', to: '2026-12-22T11:00:00.000Z' })
  })
})

describe('nearestOpenDay', () => {
  it('uses the chosen branch', () => {
    expect(nearestOpenDay(branches, 'tagamoa')).toBe(describeDate('2026-12-29').label)
  })

  it('takes the earliest day of any branch when none was chosen', () => {
    expect(nearestOpenDay(branches, null)).toBe(describeDate('2026-12-27').label)
  })

  it('has no day when the branch is closed', () => {
    expect(nearestOpenDay(branches, 'online')).toBeNull()
  })
})
