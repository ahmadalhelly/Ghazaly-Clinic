import { describe, expect, it } from 'vitest'

import { hasValidConsent } from '@/payload/collections/CaseStudies'

const now = new Date('2026-11-24T00:00:00Z')

describe('hasValidConsent', () => {
  it('requires a granted, unexpired consent', () => {
    expect(hasValidConsent({ consent: { status: 'granted', expiresAt: '2027-01-01' } }, now)).toBe(true)
    expect(hasValidConsent({ consent: { status: 'granted', expiresAt: '2026-01-01' } }, now)).toBe(false)
    expect(hasValidConsent({ consent: { status: 'pending' } }, now)).toBe(false)
    expect(hasValidConsent({}, now)).toBe(false)
  })
})
