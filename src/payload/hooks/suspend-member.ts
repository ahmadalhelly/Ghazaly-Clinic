import { APIError, type CollectionAfterChangeHook, type CollectionBeforeLoginHook } from 'payload'

import { accessEnded } from '@/domain/temporary-access'
import type { User } from '@/payload-types'

export const SUSPENDED_MESSAGE = 'الحساب ده موقوف. كلّم المدير أو المالك عشان يشغّله تاني.'

export const ENDED_MESSAGE = 'مدة الحساب ده خلصت. كلّم المدير أو المالك لو محتاج تكمّل.'

export const refuseSuspendedLogin: CollectionBeforeLoginHook<User> = ({ user }) => {
  if (user.suspended) throw new APIError(SUSPENDED_MESSAGE, 403, undefined, true)
  if (accessEnded(user)) throw new APIError(ENDED_MESSAGE, 403, undefined, true)
  return user
}

// Pausing signs the member out everywhere at once, not when their cookie runs out.
export const endSuspendedSessions: CollectionAfterChangeHook<User> = async ({ doc, previousDoc, req }) => {
  if (doc.suspended && !previousDoc?.suspended) {
    await req.payload.db.updateOne({ collection: 'users', id: doc.id, data: { sessions: [] }, req, returning: false })
  }
  return doc
}
