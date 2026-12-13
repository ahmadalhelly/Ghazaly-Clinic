import { describe, expect, it } from 'vitest'

import type { BookingFields } from '@/domain/booking'
import { dayLabelFor, fromBookingFields, toBookingChoices, withRegistrar } from '@/lib/notion/mappers'
import { effectivePermissions } from '@/payload/access/permissions'
import { DEFAULT_BOOKING_COLUMNS, parseBookingColumns } from '@/payload/admin/booking-columns'

const fields: BookingFields = {
  name: 'سارة',
  phone: '01000000000',
  mode: 'clinic',
  date: '2026-12-13',
  dayLabel: 'الأحد - طنطا',
  status: 'confirmed',
  attendance: 'unknown',
  outcome: 'unknown',
  followUp: 'inProgress',
  source: 'callCenter',
  country: 'مصر',
  caseType: 'أنف',
  procedure: null,
  payment: 'instapay',
  transferAmount: 500,
  notes: '',
}

describe('booking rows written from the panel', () => {
  it('writes every column with the names the sheet uses', () => {
    const properties = fromBookingFields(fields)
    expect(properties['حالة الحجز']).toEqual({ select: { name: 'مؤكد' } })
    expect(properties['تمت المتابعة؟']).toEqual({ status: { name: '✍️ جاري المتابعة' } })
    expect(properties['طريقة الدفع']).toEqual({ status: { name: '💳 انستا باي' } })
    expect(properties.Platform).toEqual({ select: { name: 'Call Center 📞' } })
    expect(properties['قيمة التحويل']).toEqual({ number: 500 })
  })

  it('clears cells left unknown or empty', () => {
    const properties = fromBookingFields(fields)
    expect(properties['حضر الفحص؟']).toEqual({ status: null })
    expect(properties['تمت العملية؟']).toEqual({ status: null })
    expect(properties.الإجراء).toEqual({ select: null })
    expect(properties.NOTES).toEqual({ rich_text: [] })
  })

  it('names the staff member only when Notion knows them', () => {
    expect(withRegistrar(fromBookingFields(fields), 'user-1')).toHaveProperty('Registered By', { people: [{ id: 'user-1' }] })
    expect(withRegistrar(fromBookingFields(fields), null)).not.toHaveProperty('Registered By')
  })

  it('labels the day the way the clinic does', () => {
    expect(dayLabelFor('tanta', 'sun')).toBe('الأحد - طنطا')
    expect(dayLabelFor('online', 'mon')).toBe('أونلاين')
    expect(dayLabelFor('tagamoa', 'fri')).toBeNull()
  })

  it('reads the option lists from the sheet schema', () => {
    const choices = toBookingChoices({ الدولة: { type: 'select', select: { options: [{ name: 'مصر' }] } }, NOTES: { type: 'rich_text' } })
    expect(choices).toEqual({ days: [], countries: ['مصر'], caseTypes: [], procedures: [] })
  })
})

describe('permissions taken from one member', () => {
  it('removes them from what the role grants', () => {
    expect(effectivePermissions({ role: { permissions: ['bookings', 'patientData', 'content'] }, revokedPermissions: ['patientData'] })).toEqual([
      'bookings',
      'content',
    ])
  })

  it('gives nothing without a role', () => {
    expect(effectivePermissions({ role: null, revokedPermissions: [] })).toEqual([])
  })

  it('adds the permissions given to one member on top of the role', () => {
    expect(
      effectivePermissions({
        role: { permissions: ['bookings', 'content'] },
        revokedPermissions: ['content'],
        extraPermissions: ['finance', 'bookings'],
      }),
    ).toEqual(['bookings', 'finance'])
  })

  it('gives no extras without a role', () => {
    expect(effectivePermissions({ role: null, extraPermissions: ['finance'] })).toEqual([])
  })
})

describe('booking table columns', () => {
  it('keeps only known columns and falls back to the default set', () => {
    expect(parseBookingColumns('date,evil,followedBy')).toEqual(['date', 'followedBy'])
    expect(parseBookingColumns(undefined)).toEqual(DEFAULT_BOOKING_COLUMNS)
    expect(parseBookingColumns('')).toEqual(DEFAULT_BOOKING_COLUMNS)
  })
})
