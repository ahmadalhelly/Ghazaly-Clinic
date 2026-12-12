import { describe, expect, it } from 'vitest'

import { byPresence, presenceState, sameCairoDay } from '@/domain/presence'

const now = Date.parse('2026-12-12T09:00:00Z')
const ago = (ms: number) => new Date(now - ms).toISOString()

describe('presence state', () => {
  it('is online while the panel is open and used', () => {
    expect(presenceState({ seenAt: ago(20_000), activeAt: ago(60_000) }, now)).toBe('online')
  })

  it('is idle when the panel is open but untouched', () => {
    expect(presenceState({ seenAt: ago(20_000), activeAt: ago(5 * 60_000) }, now)).toBe('idle')
  })

  it('survives one missed pulse and goes away after that', () => {
    expect(presenceState({ seenAt: ago(70_000), activeAt: ago(70_000) }, now)).toBe('online')
    expect(presenceState({ seenAt: ago(80_000), activeAt: ago(80_000) }, now)).toBe('away')
    expect(presenceState(undefined, now)).toBe('away')
  })
})

describe('presence order', () => {
  it('lists online, then idle, then the most recently seen', () => {
    const team = [
      { name: 'ب', state: 'away' as const, seenAt: ago(60 * 60_000) },
      { name: 'أ', state: 'away' as const, seenAt: ago(5 * 60_000) },
      { name: 'ج', state: 'idle' as const, seenAt: ago(10_000) },
      { name: 'د', state: 'online' as const, seenAt: ago(10_000) },
    ]
    expect([...team].sort(byPresence).map((member) => member.name)).toEqual(['د', 'ج', 'أ', 'ب'])
  })
})

describe('cairo day', () => {
  it('splits days at Cairo midnight, not UTC', () => {
    expect(sameCairoDay('2026-12-11T22:30:00Z', '2026-12-12T09:00:00Z')).toBe(true)
    expect(sameCairoDay('2026-12-11T21:30:00Z', '2026-12-12T09:00:00Z')).toBe(false)
  })
})
