import { describe, expect, it } from 'vitest'

import type { BranchSchedule } from '@/domain/branch'
import type { Closure } from '@/domain/closure'
import { addDays, clinicWeek, isClosed, openDates, toCairoDate, weekAround, weekdayOf } from '@/lib/dates'

const closure = (overrides: Partial<Closure>): Closure => ({
  notionPageId: 'c',
  reason: 'إجازة',
  from: '2026-12-01',
  to: '2026-12-03',
  branch: 'all',
  isActive: true,
  ...overrides,
})

describe('dates', () => {
  it('uses Cairo time for "today"', () => {
    expect(toCairoDate(new Date('2026-11-23T22:30:00Z'))).toBe('2026-11-24')
  })

  it('adds days across month ends', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
  })

  it('knows the weekday', () => {
    expect(weekdayOf('2026-11-24')).toBe('tue')
  })
})

describe('isClosed', () => {
  it('honours the branch and the active flag', () => {
    expect(isClosed('2026-12-02', 'tanta', [closure({})])).toBe(true)
    expect(isClosed('2026-12-02', 'tanta', [closure({ branch: 'tagamoa' })])).toBe(false)
    expect(isClosed('2026-12-02', 'tanta', [closure({ isActive: false })])).toBe(false)
    expect(isClosed('2026-12-04', 'tanta', [closure({})])).toBe(false)
  })
})

describe('openDates', () => {
  it('lists working days that are not closed', () => {
    const schedule: BranchSchedule = { notionPageId: 's', branch: 'tanta', days: ['tue'], hours: '' }
    expect(openDates(schedule, [closure({ from: '2026-12-01', to: '2026-12-01' })], '2026-11-24', 15)).toEqual(['2026-11-24', '2026-12-08'])
  })

  it('takes the week from Saturday to Friday', () => {
    expect(weekAround('2026-12-11')).toEqual({ from: '2026-12-05', to: '2026-12-11' })
    expect(weekAround('2026-12-12')).toEqual({ from: '2026-12-12', to: '2026-12-18' })
    expect(weekAround('2026-12-01')).toEqual({ from: '2026-11-28', to: '2026-12-04' })
  })

  it('moves to the coming week on a Friday', () => {
    expect(clinicWeek('2026-12-11')).toEqual({ from: '2026-12-12', to: '2026-12-18' })
    expect(clinicWeek('2026-12-10')).toEqual({ from: '2026-12-05', to: '2026-12-11' })
  })
})
