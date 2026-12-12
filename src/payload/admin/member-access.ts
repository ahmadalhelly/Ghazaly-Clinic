import type { Payload, PayloadRequest } from 'payload'

import { managesMember } from '../access/permissions'

type Staff = NonNullable<PayloadRequest['user']>

export async function canManageMember(payload: Payload, actor: Staff, memberId: number) {
  const target = await payload.findByID({ collection: 'users', id: memberId, depth: 1, overrideAccess: true, disableErrors: true })
  return target && managesMember(actor, target) ? target : null
}
