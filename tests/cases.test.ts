import { describe, expect, it } from 'vitest'

import type { Booking } from '@/domain/booking'
import { mergeCases, phoneKeys } from '@/payload/admin/data/cases'
import { tally } from '@/payload/admin/data/performance'

const TODAY = '2026-12-13'
const row = (fields: Partial<Booking>) =>
  ({ status: 'confirmed', attendance: 'unknown', outcome: 'unknown', source: 'facebook', date: '2026-12-02', phone: '', ...fields }) as Booking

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

  it('moves a carried case that never came in to the month it finally does', () => {
    const result = counts([
      { month: '2026-11', bookings: [row({ phone: '01500000006', date: '2026-11-20' })] },
      { month: '2026-12', bookings: [row({ phone: '01500000006', status: 'rescheduled', attendance: 'attended', outcome: 'done' })] },
    ])
    expect(result['2026-11']).toMatchObject({ bookings: 0, due: 0 })
    expect(result['2026-12']).toMatchObject({ bookings: 1, attended: 1, operations: 1 })
  })

  it('merges repeated rows inside one sheet and keeps the first registration', () => {
    const [sheet] = mergeCases([
      {
        month: '2026-11',
        bookings: [
          row({ phone: '01000000007', attendance: 'noShow', registeredBy: 'Ayat' }),
          row({ phone: '01000000007', attendance: 'noShow', registeredBy: 'Mariem' }),
          row({ phone: '' }),
          row({ phone: '' }),
        ],
      },
    ])
    expect(sheet?.bookings).toHaveLength(3)
    expect(sheet?.bookings[0]?.registeredBy).toBe('Ayat')
  })
})
