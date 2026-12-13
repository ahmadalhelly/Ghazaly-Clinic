import { describe, expect, it } from 'vitest'

import type { Booking } from '@/domain/booking'
import { caseGroups, findPatient, lookAlikePairs, mergeCases, nameKey, phoneKeys } from '@/payload/admin/data/cases'
import { tally } from '@/payload/admin/data/performance'

const TODAY = '2026-12-13'
const row = (fields: Partial<Booking>) =>
  ({
    name: 'سارة محمد',
    status: 'confirmed',
    attendance: 'unknown',
    outcome: 'unknown',
    source: 'facebook',
    date: '2026-12-02',
    phone: '',
    ...fields,
  }) as Booking

const counts = (sheets: { month: string; bookings: Booking[] }[]) =>
  Object.fromEntries(mergeCases(sheets).map((sheet) => [sheet.month, tally(sheet.bookings, TODAY)]))

describe('patient cases across monthly sheets', () => {
  it('reads every number in a free-typed phone cell', () => {
    expect(phoneKeys('+20 100 000 1111')).toEqual(phoneKeys('01000001111'))
    expect(phoneKeys('٠١١٢٢٢٣٣٣٤٤')).toEqual(phoneKeys('01122233344'))
    expect(phoneKeys('01200000001///01200000002')).toEqual([...phoneKeys('01200000001'), ...phoneKeys('01200000002')])
    expect(phoneKeys('+966 55 000 0003ــــــ01100000004')).toHaveLength(2)
  })

  it('counts the exam last month and the operation this month', () => {
    const result = counts([
      { month: '2026-11', bookings: [row({ phone: '01000000005', attendance: 'attended', date: '2026-11-10', registeredBy: 'Ayat' })] },
      { month: '2026-12', bookings: [row({ phone: '+20 10 00000005', status: 'rescheduled', outcome: 'done', registeredBy: 'Mariem' })] },
    ])
    expect(result['2026-11']).toMatchObject({ bookings: 1, attended: 1, operations: 0 })
    expect(result['2026-12']).toMatchObject({ bookings: 0, attended: 0, operations: 1 })
  })

  it('credits whoever followed the patient up, not the bot that registered the row', () => {
    const [sheet] = mergeCases([
      { month: '2026-12', bookings: [row({ phone: '01000000008', registeredBy: 'Ai Agent', followedUpBy: 'Mariem', outcome: 'done' })] },
    ])
    expect(sheet?.bookings[0]?.registeredBy).toBe('Mariem')
  })

  it('keeps two patients apart when they only share a phone', () => {
    const [sheet] = mergeCases([
      { month: '2026-12', bookings: [row({ phone: '01000000009', name: 'منى علي' }), row({ phone: '01000000009', name: 'هدى علي' })] },
    ])
    expect(sheet?.bookings).toHaveLength(2)
  })

  it('moves a carried case that never came in to the month it finally does', () => {
    const result = counts([
      { month: '2026-11', bookings: [row({ phone: '01500000006', date: '2026-11-20' })] },
      { month: '2026-12', bookings: [row({ phone: '01500000006', status: 'rescheduled', attendance: 'attended', outcome: 'done' })] },
    ])
    expect(result['2026-11']).toMatchObject({ bookings: 0, due: 0 })
    expect(result['2026-12']).toMatchObject({ bookings: 1, attended: 1, operations: 1 })
  })

  it('groups repeated rows of one patient inside a sheet', () => {
    const bookings = [
      row({ phone: '01000000007', name: 'سارة  محمد احمد', attendance: 'noShow' }),
      row({ phone: '+20 100 000 0007', outcome: 'done' }),
      row({ phone: '' }),
      row({ phone: '' }),
    ]
    expect(caseGroups(bookings).map((group) => group.length)).toEqual([2, 1, 1])
  })

  it('flags rows that share only a phone or only a full name', () => {
    const pairs = lookAlikePairs([
      row({ phone: '01000000010', name: 'منى علي' }),
      row({ phone: '01000000010', name: 'هدى علي' }),
      row({ phone: '01000000011', name: 'عبد الله سامي' }),
      row({ phone: '01000000012', name: 'عبدالله سامي حسن' }),
      row({ phone: '01000000013', name: 'محمد' }),
      row({ phone: '01000000014', name: 'محمد' }),
    ])
    expect(pairs.map((pair) => pair.match)).toEqual(['samePhone', 'sameName'])
    expect(nameKey('أحمد  عبد الرحمن علي')).toBe('احمد عبدالرحمن')
  })
})

describe('finding an earlier registration', () => {
  const sheets = [
    { month: '2026-11', bookings: [row({ notionPageId: 'old', name: 'منى علي حسن', phone: '+20 100 000 0030' })] },
    { month: '2026-12', bookings: [row({ notionPageId: 'new', name: 'هالة سمير', phone: '01000000031' })] },
  ]

  it('matches the phone first, whatever spaces or country code it was typed with', () => {
    expect(findPatient(sheets, { phone: '0100 000 0030', name: 'اسم تاني' })).toMatchObject({ by: 'phone', month: '2026-11' })
  })

  it('falls back to a full name, and skips the booking being edited', () => {
    expect(findPatient(sheets, { phone: '01000000099', name: 'هالة  سمير' })).toMatchObject({ by: 'name' })
    expect(findPatient(sheets, { phone: '01000000031', name: '' }, 'new')).toBeNull()
  })
})
