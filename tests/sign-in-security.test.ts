import { describe, expect, it } from 'vitest'

import { safeNext } from '@/app/(site)/two-factor/safe-next'
import { totpCodeFor, verifyTotp } from '@/lib/totp'
import { summarizeAgent } from '@/lib/user-agent'
import { wantsAlert } from '@/payload/alerts/notify-team'
import { changedFields } from '@/payload/hooks/record-change'

// RFC 6238 test key "12345678901234567890" in base32.
const RFC_SECRET = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'

describe('totp', () => {
  it('matches the RFC 6238 vector', () => {
    expect(totpCodeFor(RFC_SECRET, 59_000)).toBe('287082')
    expect(totpCodeFor(RFC_SECRET, 1_111_111_109_000)).toBe('081804')
  })

  it('accepts one step of drift and nothing further', () => {
    const now = 1_700_000_000_000
    expect(verifyTotp(RFC_SECRET, totpCodeFor(RFC_SECRET, now - 30_000), now)).not.toBeNull()
    expect(verifyTotp(RFC_SECRET, totpCodeFor(RFC_SECRET, now - 90_000), now)).toBeNull()
    expect(verifyTotp(RFC_SECRET, 'abcdef', now)).toBeNull()
  })
})

describe('safeNext', () => {
  it('keeps people inside the dashboard', () => {
    expect(safeNext('/admin/team?tab=1')).toBe('/admin/team?tab=1')
    expect(safeNext('https://evil.example')).toBe('/admin')
    expect(safeNext('//evil.example')).toBe('/admin')
    expect(safeNext('/admin\\evil')).toBe('/admin')
    expect(safeNext(undefined)).toBe('/admin')
  })
})

describe('summarizeAgent', () => {
  it('tells phones, computers and bots apart', () => {
    expect(summarizeAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1')).toEqual({ device: 'mobile', browser: 'Safari', os: 'iOS' })
    expect(summarizeAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36 Edg/131.0').browser).toBe('Edge')
    expect(summarizeAgent('curl/8.5.0').device).toBe('bot')
  })
})

describe('wantsAlert', () => {
  const role = (permissions: string[], alertEvents: string[] = []) => ({ id: 2, role: { permissions, alertEvents } }) as Parameters<typeof wantsAlert>[0]

  it('only alerts people who can open the related screen', () => {
    expect(wantsAlert(role(['bookings']), 'bookingRequested')).toBe(true)
    expect(wantsAlert(role(['content']), 'bookingRequested')).toBe(false)
    expect(wantsAlert(role(['team', 'settings']), 'siteUpdated')).toBe(false)
    expect(wantsAlert({ id: 1, isOwner: true }, 'siteUpdated')).toBe(true)
  })

  it('respects the events a role picked', () => {
    expect(wantsAlert(role(['backups'], ['backupFailed']), 'backupSucceeded')).toBe(false)
    expect(wantsAlert(role(['backups'], ['backupFailed']), 'backupFailed')).toBe(true)
  })
})

describe('changedFields', () => {
  it('lists changed fields without bookkeeping', () => {
    expect(changedFields({ title: 'a', updatedAt: '1', body: { x: 1 } }, { title: 'b', updatedAt: '2', body: { x: 1 } })).toEqual(['title'])
    expect(changedFields(undefined, { name: 'n', hash: 'h' })).toEqual(['name'])
  })
})
