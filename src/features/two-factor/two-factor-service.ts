import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

import type { Payload, PayloadRequest } from 'payload'
import QRCode from 'qrcode'

import { accessEnded } from '@/domain/temporary-access'
import { decrypt, encrypt } from '@/lib/secrets'
import { alertAccountLocked } from '@/payload/alerts/credential-alerts'
import { newTotpSecret, otpauthUri, verifyTotp } from '@/lib/totp'
import type { User } from '@/payload-types'

const ISSUER = 'لوحة الغزالي'
const RECOVERY_CODES = 8
const POLICY_TTL_MS = 60_000
const WRONG_CODES_BEFORE_LOCK = 10
const LOCK_MS = 15 * 60 * 1000

export type SessionGate = 'open' | 'challenge' | 'enroll' | 'ended'

type TwoFactor = NonNullable<User['twoFactor']>

type Staff = { id: number; email: string; _sid?: string; twoFactor?: TwoFactor | null }

const hashCode = (code: string) => createHash('sha256').update(code.replace(/[\s-]/g, '').toLowerCase()).digest('hex')

const asStrings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [])

let policy: { required: boolean; readAt: number } | null = null

export async function isTwoFactorRequired(payload: Payload): Promise<boolean> {
  if (policy && Date.now() - policy.readAt < POLICY_TTL_MS) return policy.required
  const { twoFactorRequired } = await payload.findGlobal({ slug: 'security', depth: 0, overrideAccess: true })
  policy = { required: twoFactorRequired !== false, readAt: Date.now() }
  return policy.required
}

export const forgetTwoFactorPolicy = (): void => {
  policy = null
}

async function readTwoFactor(payload: Payload, userId: number): Promise<TwoFactor> {
  const user = await payload.findByID({ collection: 'users', id: userId, depth: 0, overrideAccess: true, showHiddenFields: true })
  return user.twoFactor ?? {}
}

async function writeTwoFactor(payload: Payload, userId: number, next: TwoFactor): Promise<void> {
  await payload.update({ collection: 'users', id: userId, data: { twoFactor: next }, overrideAccess: true, context: { skipAudit: true } })
}

// Checked on every admin request: a valid password session is not enough until this session passed the second step.
export async function gateFor(payload: Payload, user: Staff): Promise<SessionGate> {
  const member = await payload.findByID({ collection: 'users', id: user.id, depth: 0, overrideAccess: true, showHiddenFields: true })
  if (accessEnded(member)) return 'ended'
  const state = member.twoFactor ?? {}
  if (state.enabledAt && state.secret) {
    return user._sid && asStrings(state.verifiedSessions).includes(user._sid) ? 'open' : 'challenge'
  }
  return (await isTwoFactorRequired(payload)) ? 'enroll' : 'open'
}

// A temporary account whose time is up is signed out on the next page it opens.
export async function endSessions(payload: Payload, userId: number | string): Promise<void> {
  await payload.db.updateOne({ collection: 'users', id: userId, data: { sessions: [] }, returning: false })
}

// For routes outside Payload's access rules: a session counts as staff only once it passed the second step.
export async function verifiedStaff(payload: Payload, headers: Headers): Promise<PayloadRequest['user']> {
  const { user } = await payload.auth({ headers })
  if (!user || user.collection !== 'users') return null
  return (await gateFor(payload, user)) === 'open' ? user : null
}

export async function isTwoFactorOn(payload: Payload, userId: number): Promise<boolean> {
  const state = await readTwoFactor(payload, userId)
  return Boolean(state.enabledAt && state.secret)
}

export async function beginEnrollment(payload: Payload, user: Staff): Promise<{ secret: string; qrSvg: string }> {
  let state = await readTwoFactor(payload, user.id)
  if (!state.pendingSecret) {
    await writeTwoFactor(payload, user.id, { ...state, pendingSecret: encrypt(newTotpSecret(), payload.secret) })
    // Two tabs opening the page together each write a secret; showing what was stored keeps both on the winner.
    state = await readTwoFactor(payload, user.id)
  }
  if (!state.pendingSecret) throw new Error('could not start two-factor enrollment')
  const secret = decrypt(state.pendingSecret, payload.secret)
  const qrSvg = await QRCode.toString(otpauthUri(secret, user.email, ISSUER), { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })
  return { secret, qrSvg }
}

function liveSessions(user: Pick<User, 'sessions'>, extra: string | undefined, verified: unknown): string[] {
  const alive = new Set((user.sessions ?? []).map((session) => session.id))
  return [...asStrings(verified).filter((sid) => alive.has(sid)), ...(extra ? [extra] : [])]
}

export async function confirmEnrollment(payload: Payload, user: Staff, code: string): Promise<string[] | null> {
  const full = await payload.findByID({ collection: 'users', id: user.id, depth: 0, overrideAccess: true, showHiddenFields: true })
  const state = full.twoFactor ?? {}
  if (!state.pendingSecret) return null
  const secret = decrypt(state.pendingSecret, payload.secret)
  const step = verifyTotp(secret, code)
  if (step === null) return null

  const codes = Array.from({ length: RECOVERY_CODES }, () =>
    randomBytes(5)
      .toString('hex')
      .replace(/(.{5})/, '$1-'),
  )
  await writeTwoFactor(payload, user.id, {
    secret: encrypt(secret, payload.secret),
    pendingSecret: null,
    enabledAt: new Date().toISOString(),
    lastStep: step,
    recoveryCodes: codes.map(hashCode),
    verifiedSessions: liveSessions(full, user._sid, state.verifiedSessions),
  })
  return codes
}

function matchRecovery(hashes: string[], code: string): number {
  const given = Buffer.from(hashCode(code))
  return hashes.findIndex((hash) => timingSafeEqual(Buffer.from(hash), given))
}

export type ChallengeResult = { ok: true; usedRecovery: boolean; recoveryLeft: number } | { ok: false; locked: boolean }

const isLocked = (state: TwoFactor, now: number) => Boolean(state.lockedUntil && new Date(state.lockedUntil).getTime() > now)

// Kept on the account rather than in memory, so neither a restart nor a new address resets the count.
async function countWrongCode(payload: Payload, member: Pick<User, 'id' | 'name'>, state: TwoFactor, now: number): Promise<ChallengeResult> {
  const wrong = (state.wrongCodes ?? 0) + 1
  const locks = wrong >= WRONG_CODES_BEFORE_LOCK
  await writeTwoFactor(payload, member.id, {
    ...state,
    wrongCodes: locks ? 0 : wrong,
    lockedUntil: locks ? new Date(now + LOCK_MS).toISOString() : state.lockedUntil,
  })
  if (locks) await alertAccountLocked(payload, member, 'twoFactor')
  return { ok: false, locked: locks }
}

export async function passChallenge(payload: Payload, user: Staff, code: string, now = Date.now()): Promise<ChallengeResult> {
  const full = await payload.findByID({ collection: 'users', id: user.id, depth: 0, overrideAccess: true, showHiddenFields: true })
  const state = full.twoFactor ?? {}
  if (!state.secret || !user._sid) return { ok: false, locked: false }
  if (isLocked(state, now)) return { ok: false, locked: true }

  const recovery = asStrings(state.recoveryCodes)
  const step = verifyTotp(decrypt(state.secret, payload.secret), code.trim(), now)
  const replayed = step !== null && typeof state.lastStep === 'number' && step <= state.lastStep
  const recoveryAt = step === null ? matchRecovery(recovery, code) : -1
  if ((step === null || replayed) && recoveryAt < 0) return countWrongCode(payload, full, state, now)

  const remaining = recoveryAt >= 0 ? recovery.filter((_, index) => index !== recoveryAt) : recovery
  await writeTwoFactor(payload, user.id, {
    ...state,
    lastStep: step !== null && !replayed ? step : state.lastStep,
    recoveryCodes: remaining,
    wrongCodes: 0,
    lockedUntil: null,
    verifiedSessions: liveSessions(full, user._sid, state.verifiedSessions),
  })
  return { ok: true, usedRecovery: recoveryAt >= 0, recoveryLeft: remaining.length }
}

export async function resetTwoFactor(payload: Payload, userId: number): Promise<void> {
  await writeTwoFactor(payload, userId, {
    secret: null,
    pendingSecret: null,
    enabledAt: null,
    lastStep: null,
    recoveryCodes: [],
    verifiedSessions: [],
    wrongCodes: 0,
    lockedUntil: null,
  })
}
