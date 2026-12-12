import { describe, expect, it } from 'vitest'

import { hashInviteToken, inviteToken, newInviteToken } from '@/features/invites/invite-token'
import { canGrant, managesMember } from '@/payload/access/permissions'
import { matchesSecret } from '@/lib/shared-secret'

type Staff = Parameters<typeof canGrant>[0]

const staff = (fields: Record<string, unknown>) => ({ collection: 'users', id: 2, ...fields }) as unknown as Staff

describe('canGrant', () => {
  const editor = staff({ role: { permissions: ['team', 'content'] } })

  it('lets a manager hand out only what they hold', () => {
    expect(canGrant(editor, ['content'])).toBe(true)
    expect(canGrant(editor, ['content', 'integrations'])).toBe(false)
  })

  it('lets the owner hand out anything', () => {
    expect(canGrant(staff({ isOwner: true }), ['integrations', 'backups'])).toBe(true)
  })

  it('gives nothing to a user whose role was deleted', () => {
    expect(canGrant(staff({ role: 7 }), ['content'])).toBe(false)
    expect(canGrant(staff({ role: 7 }), [])).toBe(true)
  })
})

describe('managesMember', () => {
  const manager = staff({ id: 2, role: { permissions: ['team', 'bookings', 'content'] } })
  const member = (id: number, fields: Record<string, unknown>) => ({ id, ...fields })

  it('lets a manager manage the rest of the team', () => {
    expect(managesMember(manager, member(5, { role: { permissions: ['bookings'] } }))).toBe(true)
    expect(managesMember(manager, member(6, { role: 9 }))).toBe(true)
  })

  it('keeps owners, other managers and the manager themselves out of reach', () => {
    expect(managesMember(manager, member(1, { isOwner: true }))).toBe(false)
    expect(managesMember(manager, member(7, { role: { permissions: ['team'] } }))).toBe(false)
    expect(managesMember(manager, member(2, { role: { permissions: ['bookings'] } }))).toBe(false)
    expect(managesMember(manager, member(8, { role: { permissions: ['integrations'] } }))).toBe(false)
  })

  it('treats a manager whose team access was taken as a regular member', () => {
    expect(managesMember(manager, member(7, { role: { permissions: ['team', 'bookings'] }, revokedPermissions: ['team'] }))).toBe(true)
  })

  it('gives the owner everyone and a regular member nobody', () => {
    expect(managesMember(staff({ id: 1, isOwner: true }), member(7, { role: { permissions: ['team'] } }))).toBe(true)
    expect(managesMember(staff({ role: { permissions: ['bookings'] } }), member(5, { role: { permissions: ['bookings'] } }))).toBe(false)
  })
})

describe('invite tokens', () => {
  it('are url safe, long, and stored only as a hash', () => {
    const token = newInviteToken()
    expect(inviteToken.safeParse(token).success).toBe(true)
    expect(hashInviteToken(token)).toMatch(/^[0-9a-f]{64}$/)
    expect(hashInviteToken(token)).not.toContain(token)
    expect(newInviteToken()).not.toBe(token)
  })

  it('rejects anything that is not a token', () => {
    expect(inviteToken.safeParse('../../admin').success).toBe(false)
  })
})

describe('matchesSecret', () => {
  const secret = 'x'.repeat(64)

  it('accepts only the exact secret', () => {
    expect(matchesSecret(secret, secret)).toBe(true)
    expect(matchesSecret(`${secret}y`, secret)).toBe(false)
    expect(matchesSecret('', secret)).toBe(false)
    expect(matchesSecret(null, secret)).toBe(false)
  })
})
