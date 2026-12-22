import { describe, expect, it } from 'vitest'

import { isSafeHref, PAGE_SLUG, RESERVED_SLUGS } from '@/domain/custom-section'

describe('section links', () => {
  it.each([
    ['/offers', true],
    ['https://wa.me/201000000000', true],
    ['//evil.example', false],
    ['javascript:alert(1)', false],
    ['http://example.com', false],
    ['data:text/html,x', false],
  ])('%s → %s', (href, safe) => {
    expect(isSafeHref(href)).toBe(safe)
  })
})

describe('page slugs', () => {
  it('accepts lowercase words joined by dashes only', () => {
    expect(PAGE_SLUG.test('winter-offers')).toBe(true)
    expect(PAGE_SLUG.test('Winter')).toBe(false)
    expect(PAGE_SLUG.test('a--b')).toBe(false)
    expect(PAGE_SLUG.test('../admin')).toBe(false)
  })

  it('keeps the site and dashboard paths reserved', () => {
    expect(RESERVED_SLUGS.has('admin')).toBe(true)
    expect(RESERVED_SLUGS.has('api')).toBe(true)
    expect(RESERVED_SLUGS.has('results')).toBe(true)
  })
})
