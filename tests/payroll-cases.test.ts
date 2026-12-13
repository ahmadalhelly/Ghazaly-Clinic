import { describe, expect, it } from 'vitest'

import type { Booking } from '@/domain/booking'
import type { Member } from '@/features/payroll/commission'
import { duplicateKey, resolveDuplicates, type CaseDecision } from '@/payload/admin/data/payroll-cases'

const members: Member[] = [
  { id: 1, name: 'Mariam', notionName: 'Marim Mohamed', baseSalary: 0 },
  { id: 2, name: 'Ayat', notionName: 'Ayat Elbehery', baseSalary: 0 },
]

let page = 0
const copy = (fields: Partial<Booking>) =>
  ({
    notionPageId: `page-${(page += 1)}`,
    name: 'أحمد عبد الستار درويش',
    phone: '01000000020',
    outcome: 'done',
    source: 'whatsapp',
    registeredBy: 'Ayat Elbehery',
    followedUpBy: null,
    ...fields,
  }) as Booking

describe('patients entered twice in one sheet', () => {
  const twoPeople = () => [
    copy({ registeredBy: 'Marim Mohamed', source: 'callCenter', phone: '+20 10 00000020' }),
    copy({ name: 'احمد عبدالستار درويش' }),
  ]

  it('sends a case two moderators followed to the shared pool by default', () => {
    const result = resolveDuplicates(twoPeople(), members, new Map())
    expect(result.bookings).toHaveLength(1)
    expect(result.bookings[0]?.source).toBe('callCenter')
    expect(result.duplicates[0]?.decision.choice).toBe('share')
    expect(result.duplicates[0]?.copies.map((row) => row.owner)).toEqual(['Marim Mohamed', 'Ayat Elbehery'])
  })

  it('gives the case to the moderator the owner picked, or drops it from commission', () => {
    const copies = twoPeople()
    const pick = (decision: CaseDecision) => resolveDuplicates(copies, members, new Map([[duplicateKey(copies), decision]])).bookings
    expect(pick({ choice: 'member', member: 1 })[0]?.followedUpBy).toBe('Marim Mohamed')
    expect(pick({ choice: 'exclude', member: null })).toEqual([])
  })

  it('pays a patient the same moderator entered twice once, as her own', () => {
    const result = resolveDuplicates([copy({ outcome: 'unknown' }), copy({})], members, new Map())
    expect(result.bookings).toHaveLength(1)
    expect(result.bookings[0]?.source).toBe('whatsapp')
  })
})
