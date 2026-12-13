import { describe, expect, it } from 'vitest'

import type { Booking } from '@/domain/booking'
import {
  callCenterShares,
  countCases,
  monthRules,
  nextTier,
  statements,
  tierCommission,
  type Member,
  type PayrollRules,
} from '@/features/payroll/commission'
import { achievementText, shareMethodLine, stripText, visibleLines } from '@/features/payroll/wording'

const tiers = [
  { from: 1, price: 350 },
  { from: 4, price: 550 },
  { from: 7, price: 750 },
  { from: 10, price: 1000 },
]

const rules: PayrollRules = { tiers, shared: true, split: 'higher', referralCaseType: 'Referral', referralPrice: 200 }

const members: Member[] = [
  { id: 1, name: 'مريم', notionName: 'Mariam', baseSalary: 4000 },
  { id: 2, name: 'آيات', notionName: 'Ayat', baseSalary: 4000 },
]

const booking = (patch: Partial<Booking>) => ({ outcome: 'done', source: 'facebook', caseType: null, registeredBy: 'Mariam', ...patch }) as Booking

describe('payroll commission', () => {
  it('pays each case at the price of the tier it falls in', () => {
    expect(tierCommission(0, tiers)).toBe(0)
    expect(tierCommission(3, tiers)).toBe(1050)
    expect(tierCommission(5, tiers)).toBe(2150)
    expect(tierCommission(11, tiers)).toBe(3 * 350 + 3 * 550 + 3 * 750 + 2 * 1000)
  })

  it('prices shared call-center cases on top of the leader, the last, or each own count', () => {
    expect(callCenterShares([5, 2], 2, { tiers, shared: true, split: 'higher' })).toEqual([650, 650])
    expect(callCenterShares([5, 2], 2, { tiers, shared: true, split: 'lower' })).toEqual([450, 450])
    expect(callCenterShares([5, 2], 2, { tiers, shared: true, split: 'own' })).toEqual([650, 450])
    expect(callCenterShares([5, 2], 0, { tiers, shared: true, split: 'own' })).toEqual([0, 0])
  })

  it('pays every shared case in full to each member, or not at all when turned off', () => {
    expect(callCenterShares([5, 2], 2, { tiers, shared: true, split: 'each' })).toEqual([1300, 900])
    expect(callCenterShares([5, 2], 2, { tiers, shared: false, split: 'each' })).toEqual([0, 0])
  })

  it('tells how many cases are left to the next tier', () => {
    expect(nextTier(5, tiers)).toEqual({ cases: 2, price: 750 })
    expect(nextTier(12, tiers)).toBeNull()
  })

  it('counts only finished operations and keeps call-center and referral cases apart', () => {
    const cases = countCases(
      [
        booking({}),
        booking({ registeredBy: ' mariam ' }),
        booking({ outcome: 'preparing' }),
        booking({ registeredBy: 'Ayat', source: 'callCenter' }),
        booking({ registeredBy: 'Ayat', caseType: 'referral' }),
        booking({ registeredBy: 'Someone else' }),
      ],
      members,
      rules.referralCaseType,
    )
    expect(cases.callCenter).toBe(1)
    expect(cases.byMember.get(1)).toEqual({ own: 2, referral: 0 })
    expect(cases.byMember.get(2)).toEqual({ own: 0, referral: 1 })
  })

  it('pays the case to whoever followed it up, falling back to the registrar when a bot did', () => {
    const cases = countCases(
      [
        booking({ registeredBy: 'Ai Agent', followedUpBy: 'Ayat' }),
        booking({ registeredBy: 'Ayat', followedUpBy: 'Mariam' }),
        booking({ followedUpBy: null }),
      ],
      members,
      rules.referralCaseType,
    )
    expect(cases.byMember.get(1)).toEqual({ own: 2, referral: 0 })
    expect(cases.byMember.get(2)).toEqual({ own: 1, referral: 0 })
  })

  it('adds salary, commission, shares, referrals and extras into the total, leader first', () => {
    const cases = {
      byMember: new Map([
        [1, { own: 2, referral: 0 }],
        [2, { own: 5, referral: 1 }],
      ]),
      callCenter: 2,
    }
    const [first, second] = statements(cases, members, rules, new Map([[1, { bonus: 500, gift: 0, eid: 100 }]]))
    expect(first?.member.id).toBe(2)
    expect(first?.total).toBe(4000 + 2150 + 650 + 200)
    expect(second?.total).toBe(4000 + 700 + 650 + 500 + 100)
  })
})

describe('payroll wording', () => {
  const statement = {
    member: members[0] as Member,
    cases: 5,
    referralCases: 0,
    commission: 2150,
    callCenter: 650,
    referral: 0,
    salary: 4000,
    extras: { bonus: 300, gift: 0, eid: 0 },
    total: 7100,
  }

  it('folds hidden lines into one line so the total still adds up', () => {
    const lines = visibleLines(statement, { callCenter: false, referral: true, bonus: true, gift: true, eid: true })
    expect(lines.map((line) => line.label)).toEqual(['المرتب الأساسي', 'كوميشن 5 حالة', 'مكافأة', 'إضافات تانية'])
    expect(lines.reduce((sum, line) => sum + line.value, 0)).toBe(statement.total)
  })

  it('cheers the leader and pushes the runner-up toward the next tier', () => {
    const second = { ...statement, member: members[1] as Member, cases: 2 }
    expect(stripText([statement, second], 1, tiers)).toContain('عاااش يا مريم')
    expect(stripText([statement, second], 2, tiers)).toContain('وراها بـ 3')
    expect(stripText([statement, second], 2, tiers)).toContain('فاضلك 2 حالات')
  })

  it('lets a month keep its own shared-case split over the general one', () => {
    expect(monthRules(rules, undefined)).toBe(rules)
    expect(monthRules(rules, 'each').split).toBe('each')
    expect(rules.split).toBe('higher')
    const cases = {
      byMember: new Map([
        [1, { own: 5, referral: 0 }],
        [2, { own: 2, referral: 0 }],
      ]),
      callCenter: 2,
    }
    const general = statements(cases, members, rules, new Map())
    const own = statements(cases, members, monthRules(rules, 'each'), new Map())
    expect(general.map((row) => row.callCenter)).toEqual([650, 650])
    expect(own.map((row) => row.callCenter)).toEqual([1300, 900])
  })

  it('tells each member how the month counted the shared cases', () => {
    expect(shareMethodLine('own')).toBe('طريقة احتساب حالات الشير: مناصفة')
    expect(shareMethodLine('each')).toBe('طريقة احتساب حالات الشير: حالة مستقلة')
    const [row] = statements({ byMember: new Map([[1, { own: 2, referral: 0 }]]), callCenter: 0 }, members, rules, new Map())
    if (!row) throw new Error('no statement')
    const lines = { callCenter: true, referral: true, bonus: true, gift: true, eid: true }
    expect(achievementText(row, lines, '2026-11', false, shareMethodLine('higher')).split('\n').at(-1)).toBe('طريقة احتساب حالات الشير: شريحة الأعلى')
    expect(achievementText(row, lines, '2026-11', false)).not.toContain('طريقة احتساب')
  })
})
