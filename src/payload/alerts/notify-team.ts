import type { Payload } from 'payload'

import { ALERT_EVENT_ACCESS, type AlertEvent } from '@/domain/alert'
import type { Permission } from '@/domain/permission'
import { accessEnded } from '@/domain/temporary-access'
import { logger } from '@/lib/logger'

import { effectivePermissions } from '../access/permissions'

type Member = {
  id: number
  isOwner?: boolean | null
  role?: { permissions?: Permission[] | null; alertEvents?: AlertEvent[] | null } | number | null
  revokedPermissions?: Permission[] | null
  extraPermissions?: Permission[] | null
  accessUntil?: string | null
}

export function wantsAlert(member: Member, event: AlertEvent): boolean {
  if (member.isOwner) return true
  if (accessEnded(member)) return false
  const access = ALERT_EVENT_ACCESS[event]
  const role = typeof member.role === 'object' ? member.role : null
  if (!role || access === 'owner' || !effectivePermissions(member).includes(access)) return false
  const chosen = role.alertEvents ?? []
  return chosen.length === 0 || chosen.includes(event)
}

// Fire and forget from the caller's point of view: a missed bell alert must never fail the action that caused it.
export async function notifyTeam(payload: Payload, event: AlertEvent, alert: { title: string; link?: string; except?: number }): Promise<void> {
  try {
    const { docs } = await payload.find({
      collection: 'users',
      limit: 200,
      depth: 1,
      overrideAccess: true,
      select: { isOwner: true, role: true, revokedPermissions: true, extraPermissions: true, accessUntil: true },
    })
    const recipients = (docs as Member[]).filter((member) => member.id !== alert.except && wantsAlert(member, event))
    await Promise.all(
      recipients.map((member) =>
        payload.create({
          collection: 'alerts',
          data: { recipient: member.id, event, title: alert.title.slice(0, 200), link: alert.link },
          overrideAccess: true,
          context: { skipAudit: true },
        }),
      ),
    )
  } catch {
    logger.warn('could not deliver a bell alert', { event })
  }
}
