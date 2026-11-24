import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

import { z } from 'zod'

export const OAUTH_STATE_COOKIE = 'gz-google-oauth'
export const OAUTH_STATE_MAX_AGE_SECONDS = 600

const statePayload = z
  .object({
    purpose: z.enum(['signIn', 'driveBackup']),
    state: z.string().min(32).max(64),
    verifier: z.string().min(43).max(128),
    backupId: z.string().uuid().optional(),
    issuedAt: z.number(),
  })
  .strict()

export type OAuthState = z.infer<typeof statePayload>

function sign(value: string, secret: string): string {
  return createHmac('sha256', `google-oauth:${secret}`).update(value).digest('base64url')
}

export function newStateValue(): string {
  return randomBytes(24).toString('base64url')
}

export function sealState(state: OAuthState, secret: string): string {
  const body = Buffer.from(JSON.stringify(state)).toString('base64url')
  return `${body}.${sign(body, secret)}`
}

export function openState(cookie: string | undefined, secret: string, now = Date.now()): OAuthState | null {
  const [body, signature] = cookie?.split('.') ?? []
  if (!body || !signature) return null
  const expected = Buffer.from(sign(body, secret))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  try {
    const state = statePayload.parse(JSON.parse(Buffer.from(body, 'base64url').toString('utf8')))
    return now - state.issuedAt <= OAUTH_STATE_MAX_AGE_SECONDS * 1000 ? state : null
  } catch {
    return null
  }
}

export function sameState(a: string, b: string): boolean {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}
