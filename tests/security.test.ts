import { describe, expect, it } from 'vitest'

import { contrastRatio, isHexColor } from '@/lib/contrast'
import { createRateLimiter } from '@/lib/rate-limit'
import { clientIp, isSameOrigin } from '@/lib/request'
import { decrypt, encrypt, isEncrypted } from '@/lib/secrets'
import { uploadTooLarge } from '@/payload/hooks/limit-upload-size'

const SECRET = 'a-payload-secret-that-is-long-enough'

describe('secrets', () => {
  it('round-trips and never stores the plain value', () => {
    const stored = encrypt('EAAG-token', SECRET)
    expect(isEncrypted(stored)).toBe(true)
    expect(stored).not.toContain('EAAG')
    expect(decrypt(stored, SECRET)).toBe('EAAG-token')
  })

  it('rejects a value encrypted with another secret', () => {
    expect(() => decrypt(encrypt('x', SECRET), `${SECRET}-other`)).toThrow()
  })
})

describe('request guards', () => {
  it('accepts only the site origin', () => {
    expect(isSameOrigin(new Headers({ origin: 'https://ghazaly.clinic' }), 'https://ghazaly.clinic/')).toBe(true)
    expect(isSameOrigin(new Headers({ origin: 'https://evil.example' }), 'https://ghazaly.clinic')).toBe(false)
    expect(isSameOrigin(new Headers(), 'https://ghazaly.clinic')).toBe(false)
  })

  it('reads the address Traefik added, not the ones the visitor sent', () => {
    expect(clientIp(new Headers({ 'x-forwarded-for': '1.2.3.4, 41.1.1.1' }))).toBe('41.1.1.1')
    expect(clientIp(new Headers({ 'x-forwarded-for': '41.1.1.1' }))).toBe('41.1.1.1')
    expect(clientIp(new Headers())).toBe('unknown')
  })
})

describe('createRateLimiter', () => {
  it('blocks after the limit and resets with the window', () => {
    const consume = createRateLimiter({ limit: 2, windowMs: 1000 })
    expect([consume('ip', 0), consume('ip', 10), consume('ip', 20)]).toEqual([true, true, false])
    expect(consume('ip', 1001)).toBe(true)
  })
})

describe('contrast', () => {
  it('validates hex colours and computes WCAG ratios', () => {
    expect(isHexColor('#D4B88C')).toBe(true)
    expect(isHexColor('red')).toBe(false)
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0)
  })
})

describe('upload size', () => {
  const MB = 1024 * 1024

  it('keeps photos and PDFs under 15 MB and videos under 50 MB', () => {
    expect(uploadTooLarge('image/jpeg', 14 * MB)).toBeNull()
    expect(uploadTooLarge('image/heic', 16 * MB)).toBe(15 * MB)
    expect(uploadTooLarge('application/pdf', 16 * MB)).toBe(15 * MB)
    expect(uploadTooLarge('video/mp4', 40 * MB)).toBeNull()
    expect(uploadTooLarge('video/mp4', 51 * MB)).toBe(50 * MB)
  })
})
