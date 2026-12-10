import type { Payload } from 'payload'

import { logger } from '@/lib/logger'
import { clientIp } from '@/lib/request'
import { summarizeAgent } from '@/lib/user-agent'
import type { LoginEvent } from '@/payload-types'

type Attempt = { outcome: LoginEvent['outcome']; email: string | null; method: LoginEvent['method']; userId?: number | null }

// A failed write here must never block or reveal anything about a sign-in, so errors are only logged.
export async function recordLoginEvent(payload: Payload, headers: Headers, attempt: Attempt): Promise<void> {
  const agent = (headers.get('user-agent') ?? '').slice(0, 400)
  try {
    await payload.create({
      collection: 'login-events',
      data: {
        outcome: attempt.outcome,
        email: attempt.email?.slice(0, 200).toLowerCase() ?? null,
        method: attempt.method,
        user: attempt.userId ?? null,
        ip: clientIp(headers).slice(0, 64),
        ...summarizeAgent(agent),
        userAgent: agent,
      },
      overrideAccess: true,
      context: { skipAudit: true },
    })
  } catch {
    logger.warn('could not record a login attempt')
  }
}

export async function recordPasswordLogin(payload: Payload, headers: Headers, email: string, succeeded: boolean): Promise<void> {
  const { docs } = await payload.find({ collection: 'users', where: { email: { equals: email.toLowerCase() } }, limit: 1, depth: 0, overrideAccess: true })
  const user = docs[0]
  const locked = Boolean(user?.lockUntil && new Date(user.lockUntil) > new Date())
  const outcome = succeeded ? 'succeeded' : !user ? 'unknownEmail' : locked ? 'locked' : 'wrongPassword'
  await recordLoginEvent(payload, headers, { outcome, email, method: 'password', userId: user?.id })
}
