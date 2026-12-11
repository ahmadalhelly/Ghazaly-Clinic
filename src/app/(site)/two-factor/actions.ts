'use server'

import config from '@payload-config'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { z } from 'zod'

import { confirmEnrollment, passChallenge } from '@/features/two-factor/two-factor-service'
import { recordLoginEvent } from '@/features/login-events/record-login-event'
import { createRateLimiter } from '@/lib/rate-limit'

import { safeNext } from './safe-next'

export type TwoFactorState = { problem?: 'code' | 'busy'; codes?: string[] }

// Keyed on the account alone: an attacker who has the password can change address at will.
const perUser = createRateLimiter({ limit: 6, windowMs: 15 * 60 * 1000 })
const code = z.string().trim().min(6).max(20)

async function signedIn() {
  const payload = await getPayload({ config })
  const requestHeaders = await headers()
  const { user } = await payload.auth({ headers: requestHeaders })
  if (!user || user.collection !== 'users') redirect('/admin/login')
  return { payload, user, requestHeaders }
}

export async function verifyCode(_: TwoFactorState, formData: FormData): Promise<TwoFactorState> {
  const { payload, user, requestHeaders } = await signedIn()
  if (!perUser(String(user.id))) return { problem: 'busy' }
  const given = code.safeParse(formData.get('code'))
  const result = given.success ? await passChallenge(payload, user, given.data) : { ok: false as const, locked: false }
  const outcome = result.ok ? 'secondStepPassed' : result.locked ? 'locked' : 'wrongCode'
  await recordLoginEvent(payload, requestHeaders, { outcome, email: user.email, method: 'twoFactor', userId: user.id })
  if (!result.ok) return { problem: result.locked ? 'busy' : 'code' }
  redirect(safeNext(formData.get('next')))
}

export async function enableTwoFactor(_: TwoFactorState, formData: FormData): Promise<TwoFactorState> {
  const { payload, user, requestHeaders } = await signedIn()
  if (!perUser(String(user.id))) return { problem: 'busy' }
  const given = code.safeParse(formData.get('code'))
  const codes = given.success ? await confirmEnrollment(payload, user, given.data) : null
  if (!codes) return { problem: 'code' }
  await recordLoginEvent(payload, requestHeaders, { outcome: 'twoFactorEnabled', email: user.email, method: 'twoFactor', userId: user.id })
  return { codes }
}
