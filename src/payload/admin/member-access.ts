import type { Payload, PayloadRequest } from 'payload'

import { canGrant, isOwnerUser } from '../access/permissions'

type Staff = NonNullable<PayloadRequest['user']>

// Owners manage everyone; a team manager only people whose role they could hand out themselves.
export async function canManageMember(payload: Payload, actor: Staff, memberId: number) {
  const target = await payload.findByID({ collection: 'users', id: memberId, depth: 1, overrideAccess: true, disableErrors: true })
  if (!target) return null
  const role = typeof target.role === 'object' ? target.role : null
  const allowed = isOwnerUser(actor) || (!target.isOwner && canGrant(actor, role?.permissions ?? []))
  return allowed ? target : null
}
