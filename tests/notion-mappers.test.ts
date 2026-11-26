import { describe, expect, it } from 'vitest'

import { branchFromDayLabel, fromClosure, monthKeyOf, toBooking, toBranchSchedule, toClosure } from '@/lib/notion/mappers'
import type { NotionPage } from '@/lib/notion/read-property'

const text = (value: string) => [{ plain_text: value }]

function page(properties: NotionPage['properties']): NotionPage {
  return { id: 'page-1', created_time: '2026-11-01T10:00:00.000Z', properties }
}

describe('toBranchSchedule', () => {
  it('maps Arabic branch and weekday names', () => {
    const schedule = toBranchSchedule(
      page({
        الفرع: { type: 'title', title: text('طنطا') },
        'الأيام المتاحة': { type: 'multi_select', multi_select: [{ name: 'الأحد' }, { name: 'الأربعاء' }] },
        التوقيت: { type: 'rich_text', rich_text: text('من 3 مساءً حتى 6 مساءً') },
      }),
    )
    expect(schedule).toEqual({ notionPageId: 'page-1', branch: 'tanta', days: ['sun', 'wed'], hours: 'من 3 مساءً حتى 6 مساءً' })
  })

  it('ignores rows for unknown branches', () => {
    expect(toBranchSchedule(page({ الفرع: { type: 'title', title: text('الإسكندرية') } }))).toBeNull()
  })
})

describe('closures', () => {
  it('reads a single-day closure for all branches', () => {
    const closure = toClosure(
      page({
        السبب: { type: 'title', title: text('عيد') },
        الفترة: { type: 'date', date: { start: '2026-12-25', end: null } },
        الفرع: { type: 'select', select: { name: 'الكل' } },
        مفعّلة: { type: 'checkbox', checkbox: true },
      }),
    )
    expect(closure).toMatchObject({ from: '2026-12-25', to: '2026-12-25', branch: 'all', isActive: true })
  })

  it('writes a one-day closure without an end date', () => {
    const properties = fromClosure({ reason: 'سفر', from: '2026-12-01', to: '2026-12-01', branch: 'tagamoa', isActive: true })
    expect(properties['الفترة'].date).toEqual({ start: '2026-12-01', end: null })
    expect(properties['الفرع'].select.name).toBe('التجمع')
  })
})

describe('toBooking', () => {
  it('derives the branch from the Day label and maps status and source', () => {
    const booking = toBooking(
      page({
        Name: { type: 'title', title: text('سارة') },
        Phone: { type: 'phone_number', phone_number: '+201000000000' },
        Day: { type: 'select', select: { name: 'الثلاثاء - التجمع' } },
        'حالة الحجز': { type: 'select', select: { name: 'مؤكد' } },
        Platform: { type: 'select', select: { name: 'Call Center 📞' } },
      }),
    )
    expect(booking).toMatchObject({ branch: 'tagamoa', status: 'confirmed', source: 'callCenter', attendance: 'unknown' })
  })

  it('falls back to safe defaults for empty rows', () => {
    expect(toBooking(page({}))).toMatchObject({ name: '', branch: null, status: 'new', source: 'unknown' })
  })

  it('reads the follow-up, payment and staff columns', () => {
    const booking = toBooking(
      page({
        'تمت المتابعة؟': { type: 'status', status: { name: '✍️ جاري المتابعة' } },
        'طريقة الدفع': { type: 'status', status: { name: '💳 انستا باي' } },
        'قيمة التحويل': { type: 'number', number: 500 },
        'Registered By': { type: 'people', people: [{ id: 'u1', name: 'منى' }] },
        'سكرين التحويل': { type: 'files', files: [{ name: 'proof.jpg', type: 'file', file: { url: 'https://files.example/proof.jpg' } }] },
      }),
    )
    expect(booking).toMatchObject({
      followUp: 'inProgress',
      payment: 'instapay',
      transferAmount: 500,
      registeredBy: 'منى',
      transferProofs: [{ name: 'proof.jpg', url: 'https://files.example/proof.jpg' }],
    })
  })
})

describe('monthKeyOf', () => {
  it('prefers the Date column', () => {
    expect(monthKeyOf(page({ Date: { type: 'date', date: { start: '2026-05-01', end: null } } }))).toBe('2026-05')
  })

  it('reads the date mentioned in the title', () => {
    const title = [{ plain_text: 'November 1, 2026', type: 'mention', mention: { type: 'date', date: { start: '2026-11-01' } } }]
    expect(monthKeyOf(page({ Name: { type: 'title', title } }))).toBe('2026-11')
  })

  it('uses the Cairo creation day for rows made just before midnight', () => {
    expect(monthKeyOf({ id: 'm', created_time: '2026-10-31T22:00:48.459Z', properties: {} })).toBe('2026-11')
  })
})

describe('branchFromDayLabel', () => {
  it.each([
    ['الأحد - طنطا', 'tanta'],
    ['أونلاين', 'online'],
    ['الأحد', null],
    [null, null],
  ])('%s → %s', (label, expected) => {
    expect(branchFromDayLabel(label)).toBe(expected)
  })
})
