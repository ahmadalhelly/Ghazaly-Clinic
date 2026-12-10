import { describe, expect, it } from 'vitest'

import { hashInviteToken, inviteToken, newInviteToken } from '@/features/invites/invite-token'
import { canGrant } from '@/payload/access/permissions'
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
