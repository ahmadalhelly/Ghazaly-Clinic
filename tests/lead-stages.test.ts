import { describe, expect, it } from 'vitest'

import type { Booking } from '@/domain/booking'
import { byAppointment, followUpReason, neighbourStage, stageOf } from '@/payload/admin/data/lead-stages'

const TODAY = '2026-12-22'

const booking = (fields: Partial<Booking>): Booking =>
  ({ status: 'confirmed', attendance: 'unknown', outcome: 'unknown', date: '2026-12-10', ...fields }) as Booking

describe('client stages', () => {
  it('separates a passed appointment nobody recorded from a real follow-up', () => {
    expect(stageOf(booking({}), TODAY)).toBe('overdue')
    expect(stageOf(booking({ attendance: 'attended' }), TODAY)).toBe('followup')
    expect(stageOf(booking({ attendance: 'noShow' }), TODAY)).toBe('followup')
    expect(stageOf(booking({ status: 'followUp' }), TODAY)).toBe('followup')
  })

  it('keeps today and later appointments in the booked column', () => {
    expect(stageOf(booking({ date: TODAY }), TODAY)).toBe('consult')
    expect(stageOf(booking({ date: null }), TODAY)).toBe('consult')
  })

  it('lets the operation outcome win over the date, and hides cancelled bookings', () => {
    expect(stageOf(booking({ outcome: 'done' }), TODAY)).toBe('done')
    expect(stageOf(booking({ outcome: 'preparing' }), TODAY)).toBe('decided')
    expect(stageOf(booking({ status: 'cancelled' }), TODAY)).toBeNull()
  })

  it('says why a client needs a follow-up', () => {
    expect(followUpReason(booking({ attendance: 'noShow' }))).toBe('ماحضرش الكشف')
    expect(followUpReason(booking({ outcome: 'hesitant', attendance: 'attended' }))).toBe('متردد في العملية')
    expect(followUpReason(booking({ attendance: 'attended' }))).toBe('حضر ولسه مفيش قرار')
  })

  it('never offers the passed-appointment stage as a place to move to', () => {
    expect(neighbourStage('consult', 1)).toBe('decided')
    expect(neighbourStage('decided', -1)).toBe('consult')
    expect(neighbourStage('overdue', -1)).toBeNull()
    expect(neighbourStage('overdue', 1)).toBe('decided')
    expect(neighbourStage('followup', 1)).toBeNull()
    expect(neighbourStage('inquiry', 1)).toBeNull()
  })

  it('puts the nearest upcoming appointment first and the latest passed one first', () => {
    const early = booking({ date: '2026-12-10' })
    const late = booking({ date: '2026-12-20' })
    expect([late, early].sort(byAppointment('consult'))).toEqual([early, late])
    expect([early, late].sort(byAppointment('overdue'))).toEqual([late, early])
  })
})
