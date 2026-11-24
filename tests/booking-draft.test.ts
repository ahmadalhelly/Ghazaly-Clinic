import { describe, expect, it } from 'vitest'

import { bookingDraftSchema, normalizePhone } from '@/features/booking/booking-draft-schema'
import { fillTemplate } from '@/features/booking/message-template'

describe('normalizePhone', () => {
  it.each([
    ['01012345678', '+201012345678'],
    ['010 1234 5678', '+201012345678'],
    ['00966500000000', '+966500000000'],
    ['+201012345678', '+201012345678'],
  ])('%s → %s', (raw, expected) => {
    expect(normalizePhone(raw)).toBe(expected)
  })
})

describe('bookingDraftSchema', () => {
  it('rejects malformed phones', () => {
    const result = bookingDraftSchema.safeParse({ draftKey: crypto.randomUUID(), phone: '<script>' })
    expect(result.success).toBe(false)
  })
})

describe('fillTemplate', () => {
  it('fills known placeholders and drops missing ones', () => {
    expect(fillTemplate('أهلاً {الاسم}، ميعادك {اليوم} {الساعة}', { 'الاسم': 'منى', 'اليوم': 'الأحد' })).toBe('أهلاً منى، ميعادك الأحد')
  })
})
