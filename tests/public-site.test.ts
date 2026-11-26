import { describe, expect, it } from 'vitest'

import { socialLinks } from '@/components/layout/SiteFooter/social-links'
import type { ProcedurePrice } from '@/domain/procedure'
import { bookingSchema, toLocalMobile } from '@/features/booking/booking-schema'
import { consultationFees } from '@/features/booking/consultation-fees'
import { daysLabel, shortHours } from '@/features/booking/schedule-text'
import { noorReply, type NoorKnowledge } from '@/features/noor/noor-replies'
import { contentSecurityPolicy } from '@/lib/csp'

const price = (name: string, tanta: number | null, cairo: number | null): ProcedurePrice => ({
  notionPageId: name,
  name,
  kind: 'consultation',
  category: '',
  tantaPriceEgp: tanta,
  cairoPriceEgp: cairo,
  isActiveInBot: true,
})

describe('schedule text', () => {
  it('shortens the hours the way the design shows them', () => {
    expect(shortHours('من 3 مساءً حتى 6 مساءً')).toBe('3 إلى 6 مساءً')
    expect(shortHours('بعد الساعة 6 مساءً')).toBe('بعد 6 مساءً')
    expect(shortHours('مواعيد خاصة')).toBe('مواعيد خاصة')
  })

  it('lists days in week order', () => {
    expect(daysLabel(['wed', 'sun'])).toBe('الأحد والأربعاء')
    expect(daysLabel(['tue'])).toBe('الثلاثاء')
  })
})

describe('consultationFees', () => {
  it('reads one fee per place from the Notion price list', () => {
    const fees = consultationFees([
      price('🩺 كشف أونلاين', 700, null),
      price('🩺 كشف في العيادة - طنطا', 450, null),
      price('🩺 كشف في العيادة - التجمع', null, 600),
      { ...price('شفط دهون', 30000, 40000), kind: 'operation' },
    ])
    expect(fees).toEqual({ online: 700, tanta: 450, tagamoa: 600 })
  })
})

describe('booking form', () => {
  const valid = {
    requestId: '1b4e28ba-2fa1-41d2-883f-0016d3cca427',
    branch: 'tanta',
    date: '2026-12-02',
    name: 'أحمد محمد',
    phone: '+20 104 437 8856',
  }

  it('normalises Egyptian mobiles typed in any form', () => {
    expect(toLocalMobile('٠١٠٤٤٣٧٨٨٥٦')).toBe('01044378856')
    expect(toLocalMobile('0020-104-437-8856')).toBe('01044378856')
  })

  it('accepts a complete request and rejects extra or bad fields', () => {
    expect(bookingSchema.parse(valid).phone).toBe('01044378856')
    expect(bookingSchema.safeParse({ ...valid, phone: '0123' }).success).toBe(false)
    expect(bookingSchema.safeParse({ ...valid, branch: 'alex' }).success).toBe(false)
    expect(bookingSchema.safeParse({ ...valid, admin: true }).success).toBe(false)
  })
})

describe('noorReply', () => {
  const knowledge: NoorKnowledge = {
    canBook: true,
    specialties: [{ name: 'تجميل الأنف', summary: 'تجميل الأنف بالبيزو.', procedures: ['تجميل الأنف بالبيزو'] }],
    branches: [
      { name: 'طنطا', place: 'شارع الاستاد', daysLabel: 'الأحد والأربعاء', hours: '3 إلى 6 مساءً', fee: 450, online: false },
      { name: 'أونلاين', place: '', daysLabel: 'الأحد والأربعاء', hours: 'بعد 6 مساءً', fee: 700, online: true },
    ],
  }

  it('answers from the live schedule and fees', () => {
    expect(noorReply('المواعيد والفروع', knowledge).text).toContain('طنطا (شارع الاستاد): الأحد والأربعاء 3 إلى 6 مساءً.')
    expect(noorReply('سعر الكشف', knowledge).text).toContain('450 جنيه في طنطا، و700 جنيه أونلاين')
  })

  it('offers booking for a named specialty', () => {
    expect(noorReply('عايز اعمل تجميل الأنف', knowledge).action).toEqual({ kind: 'book', label: 'احجز كشف تجميل الأنف', procedure: 'تجميل الأنف' })
  })

  it('hands anything else to the team', () => {
    expect(noorReply('ينفع أسافر بعد العملية؟', knowledge).action?.kind).toBe('whatsapp')
    expect(noorReply('احجز', { ...knowledge, canBook: false }).action?.kind).toBe('whatsapp')
  })
})

describe('socialLinks', () => {
  it('builds profile links from handles and drops anything else', () => {
    const links = socialLinks({
      facebook: 'https://www.facebook.com/Ghazaly.Clinics',
      instagram: '@ghazaly.clinic',
      tiktok: 'javascript:alert(1)',
      youtube: '',
    })
    expect(links.map((link) => link.href)).toEqual(['https://www.facebook.com/Ghazaly.Clinics', 'https://www.instagram.com/ghazaly.clinic'])
  })
})

describe('contentSecurityPolicy', () => {
  it('allows scripts only with the nonce in production', () => {
    const policy = contentSecurityPolicy('abc', true)
    expect(policy).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'")
    expect(policy).not.toContain('unsafe-eval')
    expect(policy).toContain("frame-ancestors 'none'")
  })
})
