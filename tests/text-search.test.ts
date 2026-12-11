import { describe, expect, it } from 'vitest'

import { matchesClient } from '@/payload/admin/text-search'

describe('matchesClient', () => {
  it('matches names regardless of hamza and taa marbuta', () => {
    expect(matchesClient('اسراء', 'إسراء محمد')).toBe(true)
    expect(matchesClient('فاطمه', 'فاطمة علي')).toBe(true)
    expect(matchesClient('منى', 'سارة')).toBe(false)
  })

  it('matches phones in any shape', () => {
    expect(matchesClient('01012345678', 'x', '+20 101 234 5678')).toBe(true)
    expect(matchesClient('٠١٠١٢٣', 'x', '01012345678')).toBe(true)
    expect(matchesClient('5678', 'x', '201012345678')).toBe(true)
    expect(matchesClient('99', 'x', '01099')).toBe(false)
  })

  it('never matches a phone that is hidden', () => {
    expect(matchesClient('0101', 'x', '')).toBe(false)
  })
})
