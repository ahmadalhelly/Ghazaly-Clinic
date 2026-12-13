import { describe, expect, it } from 'vitest'

import type { Booking } from '@/domain/booking'
import { applyRules, decodeRules, encodeRule, filterFields } from '@/payload/admin/booking-filters'

function booking(change: Partial<Booking>): Booking {
  return {
    notionPageId: crypto.randomUUID(),
    name: '',
    phone: '',
    branch: null,
    mode: null,
    date: null,
    status: 'new',
    attendance: 'unknown',
    outcome: 'unknown',
    source: 'unknown',
    caseType: null,
    notes: '',
    createdAt: '2026-12-01T10:00:00.000Z',
    dayLabel: null,
    procedure: null,
    country: null,
    followUp: 'unknown',
    payment: 'unknown',
    transferAmount: null,
    transferProofs: [],
    registeredBy: null,
    lastEditedBy: null,
    followedUpBy: null,
    lastEditedAt: null,
    notionUrl: null,
    ...change,
  }
}

const rows = [
  booking({ name: 'أحمد علي', status: 'confirmed', transferAmount: 500, date: '2026-12-13', caseType: 'أنف' }),
  booking({ name: 'سارة', status: 'new', transferAmount: null, date: '2026-12-20', registeredBy: 'Ahmad' }),
  booking({ name: 'منى', status: 'cancelled', transferAmount: 1500, date: '2026-12-02' }),
]

const names = (list: Booking[]) => list.map((item) => item.name)

describe('booking filters', () => {
  it('matches text loosely across alef and taa marbuta forms', () => {
    expect(names(applyRules(rows, [{ field: 'name', op: 'has', value: 'احمد' }], 'all'))).toEqual(['أحمد علي'])
  })

  it('compares numbers and dates', () => {
    expect(names(applyRules(rows, [{ field: 'amount', op: 'gt', value: '600' }], 'all'))).toEqual(['منى'])
    expect(names(applyRules(rows, [{ field: 'date', op: 'after', value: '2026-12-10' }], 'all'))).toEqual(['أحمد علي', 'سارة'])
  })

  it('finds empty and filled cells', () => {
    expect(names(applyRules(rows, [{ field: 'amount', op: 'empty', value: '' }], 'all'))).toEqual(['سارة'])
    expect(names(applyRules(rows, [{ field: 'registeredBy', op: 'filled', value: '' }], 'all'))).toEqual(['سارة'])
  })

  it('joins rules with all or any', () => {
    const rules = [
      { field: 'status', op: 'is', value: 'confirmed' },
      { field: 'status', op: 'is', value: 'cancelled' },
    ]
    expect(applyRules(rows, rules, 'all')).toHaveLength(0)
    expect(names(applyRules(rows, rules, 'any'))).toEqual(['أحمد علي', 'منى'])
  })

  it('drops unknown or private rules read from the address bar', () => {
    const raw = [encodeRule({ field: 'phone', op: 'has', value: '010' }), 'nope~is~x', 'name~is~', encodeRule({ field: 'notes', op: 'has', value: 'a~b' })]
    expect(decodeRules(raw, false)).toEqual([{ field: 'notes', op: 'has', value: 'a~b' }])
    expect(decodeRules(raw, true)).toHaveLength(2)
    expect(filterFields(false).some((field) => field.key === 'phone')).toBe(false)
  })
})
