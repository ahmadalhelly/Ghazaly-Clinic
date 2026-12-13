import type { PayloadRequest } from 'payload'

import { invitePath } from '@/features/invites/invite-token'
import { decrypt } from '@/lib/secrets'

import { canGrant } from '../../access/permissions'

export type InviteState = 'open' | 'stopped' | 'expired' | 'full'

export type InviteRow = {
  id: number
  label: string
  roleName: string
  link: string
  uses: number
  maxUses: number | null
  expiresAt: string | null
  state: InviteState
  members: string[]
}

function stateOf(invite: { active?: boolean | null; expiresAt?: string | null; maxUses?: number | null; uses?: number | null }): InviteState {
  if (!invite.active) return 'stopped'
  if (invite.expiresAt && new Date(invite.expiresAt) <= new Date()) return 'expired'
  if (invite.maxUses && (invite.uses ?? 0) >= invite.maxUses) return 'full'
  return 'open'
}

// Callers check the team permission first: this reads the sealed token, which field access hides from everyone.
export async function loadInvites(req: PayloadRequest): Promise<InviteRow[]> {
  const { payload } = req
  const invites = await payload.find({ collection: 'invites', limit: 30, depth: 1, overrideAccess: true, req, sort: '-createdAt' })
  if (invites.docs.length === 0) return []

  const ids = invites.docs.map((invite) => invite.id)
  const members = await payload.find({
    collection: 'users',
    where: { invite: { in: ids } },
    limit: 200,
    depth: 0,
    overrideAccess: true,
    req,
    select: { name: true, invite: true },
  })
  const membersOf = new Map<number, string[]>()
  for (const member of members.docs) {
    const inviteId = typeof member.invite === 'object' ? member.invite?.id : member.invite
    if (inviteId) membersOf.set(inviteId, [...(membersOf.get(inviteId) ?? []), member.name])
  }

  return invites.docs.map((invite) => {
    const role = typeof invite.role === 'object' ? invite.role : null
    const token = invite.sealedToken ? decrypt(invite.sealedToken, payload.secret) : null
    // A link for a role wider than the viewer's own would let them hand that role out anyway.
    const shareable = token && role && canGrant(req.user, role.permissions ?? [])
    return {
      id: invite.id,
      label: invite.label,
      roleName: role?.name ?? '',
      link: shareable ? new URL(invitePath(token), payload.config.serverURL).toString() : '',
      uses: invite.uses ?? 0,
      maxUses: invite.maxUses ?? null,
      expiresAt: invite.expiresAt ?? null,
      state: stateOf(invite),
      members: membersOf.get(invite.id) ?? [],
    }
  })
}
