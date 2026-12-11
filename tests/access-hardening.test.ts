import { pbkdf2Sync } from 'node:crypto'

import type { Access, CollectionConfig, GlobalConfig, PayloadRequest } from 'payload'
import { describe, expect, it } from 'vitest'

import { forgetTwoFactorPolicy } from '@/features/two-factor/two-factor-service'
import { createFailureLimiter, createRateLimiter } from '@/lib/rate-limit'
import { hasMalformedId } from '@/lib/rest-path'
import { readJsonBody } from '@/lib/shared-secret'
import { withSecondStep } from '@/payload/access/second-step'
import { matchesPassword } from '@/payload/auth/password'
import { Media } from '@/payload/collections/Media'

type TwoFactorState = { secret?: string; enabledAt?: string; verifiedSessions?: string[] }

function requestFor(user: Record<string, unknown> | null, twoFactor: TwoFactorState = {}, required = true): PayloadRequest {
  forgetTwoFactorPolicy()
  const payload = {
    findByID: async () => ({ twoFactor }),
    findGlobal: async () => ({ twoFactorRequired: required }),
  }
  return { user, payload, context: {} } as unknown as PayloadRequest
}

const staffOnly: Access = ({ req }) => Boolean(req.user)

type Rules = Record<string, (args: { req: PayloadRequest }) => unknown>

function run(rules: Rules, operation: string, req: PayloadRequest): unknown {
  const rule = rules[operation]
  if (!rule) throw new Error(`no ${operation} rule`)
  return rule({ req })
}

function guarded() {
  const { collections, globals } = withSecondStep({
    collections: [{ slug: 'pages', fields: [], access: { read: staffOnly } } as CollectionConfig, { slug: 'users', auth: true, fields: [] } as CollectionConfig],
    globals: [{ slug: 'home', fields: [] } as GlobalConfig],
  })
  const [pages, users] = collections.map((collection) => collection.access as Rules)
  return { pages: pages as Rules, users: users as Rules, home: globals[0]?.access as Rules }
}

const staff = { id: 1, collection: 'users', _sid: 's1' }

describe('second step on every access rule', () => {
  it('treats a password-only session as a visitor', async () => {
    const { pages, users, home } = guarded()
    const req = requestFor(staff)
    expect(await run(pages, 'read', req)).toBe(false)
    expect(await run(users, 'update', req)).toBe(false)
    expect(await run(home, 'update', req)).toBe(false)
    expect(await run(users, 'admin', req)).toBe(false)
  })

  it('opens once this session passed the code', async () => {
    const { pages, users } = guarded()
    const req = requestFor(staff, { secret: 'x', enabledAt: '2026-01-01', verifiedSessions: ['s1'] })
    expect(await run(pages, 'read', req)).toBe(true)
    expect(await run(users, 'admin', req)).toBe(true)
  })

  it('does not trust a code passed on another session', async () => {
    const { pages } = guarded()
    expect(await run(pages, 'read', requestFor(staff, { secret: 'x', enabledAt: '2026-01-01', verifiedSessions: ['other'] }))).toBe(false)
  })

  it('leaves accounts alone when the clinic made the second step optional', async () => {
    const { pages } = guarded()
    expect(await run(pages, 'read', requestFor(staff, {}, false))).toBe(true)
  })
})

describe('REST ids', () => {
  it('refuses ids Payload would read as another document', () => {
    expect(hasMalformedId(['users', '1.json'])).toBe(true)
    expect(hasMalformedId(['users', '1.0'])).toBe(true)
    expect(hasMalformedId(['case-studies', 'versions', '3e1'])).toBe(true)
    expect(hasMalformedId(['users', '1'])).toBe(false)
    expect(hasMalformedId(['users', 'login'])).toBe(false)
    expect(hasMalformedId(['media', 'file', '1.webp'])).toBe(false)
  })
})

describe('media read rule', () => {
  const read = Media.access?.read as Access
  const as = (permissions: string[] | null) =>
    read({ req: { user: permissions && { id: 2, collection: 'users', role: { permissions } } } as unknown as PayloadRequest })

  it('shows visitors site images and only consented, published case photos', () => {
    const rule = JSON.stringify(as(null))
    expect(rule).toContain('"site"')
    expect(rule).toContain('publicUntil')
    expect(rule).not.toContain('consent')
  })

  it('gives the content team case photos but never consent forms', () => {
    expect(as(['content'])).toEqual({ purpose: { not_equals: 'consent' } })
    expect(as(['patientData'])).toBe(true)
  })
})

describe('current password check', () => {
  it('matches the hash formats Payload writes', async () => {
    const salt = 'abcd'
    const modern = `pbkdf2-sha256-v1:${pbkdf2Sync('secret-pass', salt, 600_000, 32, 'sha256').toString('hex')}`
    const legacy = pbkdf2Sync('secret-pass', salt, 25_000, 512, 'sha256').toString('hex')
    expect(await matchesPassword('secret-pass', { hash: modern, salt })).toBe(true)
    expect(await matchesPassword('secret-pass', { hash: legacy, salt })).toBe(true)
    expect(await matchesPassword('wrong', { hash: modern, salt })).toBe(false)
    expect(await matchesPassword('', { hash: modern, salt })).toBe(false)
  })
})

describe('limiters', () => {
  it('counts only failures and clears on success', () => {
    const limiter = createFailureLimiter({ limit: 2, windowMs: 1000 })
    limiter.failed('a', 0)
    limiter.failed('a', 0)
    expect(limiter.blocked('a', 10)).toBe(true)
    expect(limiter.blocked('a', 1001)).toBe(false)
    limiter.succeeded('a')
    expect(limiter.blocked('a', 10)).toBe(false)
  })

  it('keeps live limits when flooded with new keys', () => {
    const consume = createRateLimiter({ limit: 1, windowMs: 60_000 })
    consume('victim', 0)
    for (let index = 0; index < 10_050; index++) consume(`flood-${index}`, 1)
    expect(consume('victim', 2)).toBe(false)
  })
})

describe('readJsonBody', () => {
  const post = (body: string) => new Request('http://x/', { method: 'POST', body })

  it('reads a body under the cap and refuses one over it', async () => {
    expect(await readJsonBody(post('{"a":1}'), 100)).toEqual({ ok: true, body: { a: 1 } })
    expect(await readJsonBody(post(JSON.stringify({ a: 'x'.repeat(200) })), 100)).toEqual({ ok: false, status: 413 })
    expect(await readJsonBody(post('not json'), 100)).toEqual({ ok: false, status: 400 })
  })
})
