import { APIError, type CollectionBeforeChangeHook } from 'payload'

import type { User } from '@/payload-types'

import { matchesPassword } from '../auth/password'

type Incoming = Partial<User> & { password?: unknown; currentPassword?: unknown }

// An open session alone must not be enough to take an account over: changing your own email or
// password needs the current password. Payload then signs out every other session on a password change.
export const confirmOwnCredentials: CollectionBeforeChangeHook<User> = async ({ data, originalDoc, operation, req }) => {
  const incoming = data as Incoming
  const { currentPassword, ...rest } = incoming
  if (operation !== 'update' || !originalDoc || req.user?.collection !== 'users' || req.user.id !== originalDoc.id) return rest

  const changesEmail = typeof incoming.email === 'string' && incoming.email.trim().toLowerCase() !== originalDoc.email.toLowerCase()
  const changesPassword = typeof incoming.password === 'string' && incoming.password !== ''
  if (!changesEmail && !changesPassword) return rest

  const stored = await req.payload.db.findOne<User & { hash?: string; salt?: string }>({
    collection: 'users',
    where: { id: { equals: originalDoc.id } },
    req,
  })
  if (typeof currentPassword !== 'string' || !stored || !(await matchesPassword(currentPassword, stored))) {
    throw new APIError('اكتب كلمة السر الحالية صح عشان تغيّر الإيميل أو كلمة السر.', 403, undefined, true)
  }
  return rest
}
