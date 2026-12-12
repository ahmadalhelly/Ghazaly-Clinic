export const PULSE_MS = 30_000

// A missed pulse or two (a slow network, a tab switch) must not flip someone offline.
const OPEN_WITHIN_MS = PULSE_MS * 2.5
const ACTIVE_WITHIN_MS = 2 * 60_000

export type PresenceState = 'online' | 'idle' | 'away'

export type PresenceRecord = { seenAt: string | null; activeAt: string | null }

export function presenceState(record: PresenceRecord | undefined, now: number): PresenceState {
  const seen = record?.seenAt ? Date.parse(record.seenAt) : 0
  if (now - seen > OPEN_WITHIN_MS) return 'away'
  const active = record?.activeAt ? Date.parse(record.activeAt) : 0
  return now - active <= ACTIVE_WITHIN_MS ? 'online' : 'idle'
}

const ORDER: Record<PresenceState, number> = { online: 0, idle: 1, away: 2 }

export function byPresence<T extends { state: PresenceState; seenAt: string | null; name: string }>(a: T, b: T): number {
  return ORDER[a.state] - ORDER[b.state] || (b.seenAt ?? '').localeCompare(a.seenAt ?? '') || a.name.localeCompare(b.name, 'ar')
}

const cairoDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' })

export const sameCairoDay = (a: string | Date, b: string | Date): boolean => cairoDay.format(new Date(a)) === cairoDay.format(new Date(b))
