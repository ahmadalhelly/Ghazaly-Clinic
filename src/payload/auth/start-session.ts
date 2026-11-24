import { createLocalReq, getFieldsToSign, jwtSign, type Payload } from 'payload'
import { addSessionToUser, generatePayloadCookie } from 'payload/shared'

import type { User } from '@/payload-types'

export type StartedSession = { cookie: string }

// Mirrors the last steps of Payload's password login (session row, signed JWT, auth cookie)
// for a user whose identity was already proven by Google. Returns null for unknown or locked accounts.
export async function startSessionFor(payload: Payload, email: string): Promise<StartedSession | null> {
  const users = payload.collections.users.config
  const req = await createLocalReq({}, payload)
  const user = await payload.db.findOne<User>({ collection: 'users', where: { email: { equals: email } }, req })
  if (!user) return null
  if (typeof user.lockUntil === 'string' && new Date(user.lockUntil) > new Date()) return null

  const { sid } = await addSessionToUser({ collectionConfig: users, payload, req, user: { ...user, collection: 'users' } })
  const { token } = await jwtSign({
    fieldsToSign: getFieldsToSign({ collectionConfig: users, email, sid, user: { ...user, collection: 'users' } }),
    secret: payload.secret,
    tokenExpiration: users.auth.tokenExpiration,
  })
  return { cookie: generatePayloadCookie({ collectionAuthConfig: users.auth, cookiePrefix: payload.config.cookiePrefix, token }) }
}
