import { describe, expect, it } from 'vitest'

import { DAY_TIMES, isWaiting } from '@/domain/publish-time'
import { cairoInstant } from '@/lib/dates'

describe('publish time', () => {
  it('reads the picked hour as Cairo time in winter and in summer', () => {
    expect(cairoInstant('2026-12-24', '20:00').toISOString()).toBe('2026-12-24T18:00:00.000Z')
    expect(cairoInstant('2027-07-01', '20:00').toISOString()).toBe('2027-07-01T17:00:00.000Z')
  })

  it('waits only for a time still ahead', () => {
    const now = Date.parse('2026-12-22T15:00:00Z')
    expect(isWaiting('2026-12-22T15:00:01Z', now)).toBe(true)
    expect(isWaiting('2026-12-22T14:59:59Z', now)).toBe(false)
    expect(isWaiting(null, now)).toBe(false)
  })

  it('offers every half hour once', () => {
    expect(DAY_TIMES).toHaveLength(48)
    expect(DAY_TIMES[40]?.value).toBe('20:00')
  })
})
