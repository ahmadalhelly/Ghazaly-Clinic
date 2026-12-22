import { afterEach, describe, expect, it, vi } from 'vitest'

import { bookingSchema } from '@/features/booking/booking-schema'
import { clickIdFrom, pixelUrl } from '@/lib/ad-pixel'
import { contentSecurityPolicy } from '@/lib/csp'
import { bookingConversion, sendBookingConversion } from '@/lib/social/meta-conversions'

const now = Date.parse('2026-12-22T14:30:00Z')
const visitor = { eventId: 'a1', siteUrl: 'https://ghazalyclinics.com', ip: '203.0.113.7', userAgent: 'Test', now }

afterEach(() => vi.unstubAllGlobals())

describe('clickIdFrom', () => {
  it('builds the click id in Meta’s format', () => {
    expect(clickIdFrom('?utm_source=fb&fbclid=IwAR0_x-9', now)).toBe(`fb.1.${now}.IwAR0_x-9`)
  })

  it('ignores a missing or odd value', () => {
    expect(clickIdFrom('?utm_source=fb', now)).toBeNull()
    expect(clickIdFrom('?fbclid=%3Cscript%3E', now)).toBeNull()
  })
})

describe('pixelUrl', () => {
  it('sends the site address only', () => {
    const url = new URL(pixelUrl({ pixelId: '1234567890', event: 'ViewContent', eventId: 'a1', origin: 'https://ghazalyclinics.com', now }))
    expect(url.origin + url.pathname).toBe('https://www.facebook.com/tr/')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      id: '1234567890',
      ev: 'ViewContent',
      dl: 'https://ghazalyclinics.com/',
      eid: 'a1',
      ts: String(now),
    })
  })

  it('stays inside the address the page policy allows', () => {
    expect(contentSecurityPolicy('abc', true)).toContain("connect-src 'self' https://www.facebook.com/tr/;")
  })
})

describe('bookingConversion', () => {
  it('carries nothing about the patient', () => {
    expect(bookingConversion({ ...visitor, click: `fb.1.${now}.x` })).toEqual({
      event_name: 'Schedule',
      event_time: now / 1000,
      event_id: 'a1',
      action_source: 'website',
      event_source_url: 'https://ghazalyclinics.com/',
      user_data: { client_ip_address: '203.0.113.7', client_user_agent: 'Test', fbc: `fb.1.${now}.x` },
    })
  })

  it('keeps the token out of the address and never throws', async () => {
    const send = vi.fn().mockRejectedValue(new Error('offline'))
    vi.stubGlobal('fetch', send)
    await expect(sendBookingConversion({ ...visitor, pixelId: '1234567890', token: 'secret-token' })).resolves.toBeUndefined()
    expect(send.mock.calls[0]?.[0]).toMatch(/\/1234567890\/events$/)
  })
})

describe('bookingSchema', () => {
  const booking = { requestId: '7f0c0a3e-3f0b-4c4e-9a55-0d9b2f6f3a11', branch: 'tanta', date: '2026-12-23', name: 'تجربة', phone: '01000000000' }

  it('drops a broken click id instead of refusing the booking', () => {
    const parsed = bookingSchema.safeParse({ ...booking, adClick: 'whatever' })
    expect(parsed.success && parsed.data.adClick).toBeUndefined()
    expect(parsed.success).toBe(true)
  })
})
