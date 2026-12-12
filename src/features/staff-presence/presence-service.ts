import type { Payload } from 'payload'

import { byPresence, presenceState, sameCairoDay, type PresenceState } from '@/domain/presence'
import { staffPhotoUrl } from '@/features/staff-photo/photo-url'

export type TeamMemberNow = {
  id: number
  name: string
  photo: string | null
  role: string
  state: PresenceState
  page: string | null
  firstSeenAt: string | null
  seenAt: string | null
  activeAt: string | null
}

const quiet = { overrideAccess: true, context: { skipAudit: true } } as const

export async function recordPulse(payload: Payload, memberId: number, page: string | null, active: boolean, now = new Date()): Promise<void> {
  const at = now.toISOString()
  const { docs } = await payload.find({ collection: 'staff-presence', where: { member: { equals: memberId } }, limit: 1, depth: 0, ...quiet })
  const current = docs[0]
  const firstSeenAt = current?.firstSeenAt && sameCairoDay(current.firstSeenAt, now) ? current.firstSeenAt : at
  const data = { page, seenAt: at, firstSeenAt, ...(active || !current?.activeAt ? { activeAt: at } : {}) }
  if (current) await payload.update({ collection: 'staff-presence', id: current.id, data, depth: 0, ...quiet })
  else await payload.create({ collection: 'staff-presence', data: { member: memberId, ...data }, depth: 0, ...quiet })
}

export async function loadTeamNow(payload: Payload, viewerId: number, now = Date.now()): Promise<TeamMemberNow[]> {
  const [members, presence] = await Promise.all([
    payload.find({
      collection: 'users',
      limit: 200,
      depth: 1,
      overrideAccess: true,
      select: { name: true, role: true, isOwner: true, photoAt: true },
    }),
    payload.find({ collection: 'staff-presence', limit: 200, depth: 0, overrideAccess: true }),
  ])
  const byMember = new Map(presence.docs.map((row) => [typeof row.member === 'object' ? row.member?.id : row.member, row]))
  return members.docs
    .filter((member) => member.id !== viewerId)
    .map((member) => {
      const row = byMember.get(member.id)
      const state = presenceState({ seenAt: row?.seenAt ?? null, activeAt: row?.activeAt ?? null }, now)
      const role = member.isOwner ? 'المالك' : typeof member.role === 'object' && member.role ? member.role.name : ''
      return {
        id: member.id,
        name: member.name,
        photo: staffPhotoUrl(member.id, member.photoAt),
        role,
        state,
        page: state === 'away' ? null : (row?.page ?? null),
        firstSeenAt: row?.firstSeenAt && sameCairoDay(row.firstSeenAt, new Date(now)) ? row.firstSeenAt : null,
        seenAt: row?.seenAt ?? null,
        activeAt: row?.activeAt ?? null,
      }
    })
    .sort(byPresence)
}
