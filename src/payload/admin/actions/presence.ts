'use server'

import { z } from 'zod'

import { loadTeamNow, recordPulse, type TeamMemberNow } from '@/features/staff-presence/presence-service'

import { can } from '../../access/permissions'
import { locate } from '../shell/nav-entries'
import { currentSession } from '../session'

const pulseInput = z.object({ path: z.string().max(300), active: z.boolean() }).strict()

// Every open panel tab reports in; only people allowed to see the team get the list back.
export async function pulse(input: { path: string; active: boolean }): Promise<TeamMemberNow[] | null> {
  const parsed = pulseInput.safeParse(input)
  if (!parsed.success) return null
  const { payload, user } = await currentSession()
  if (!user) return null
  const page = locate(parsed.data.path, payload.config.routes.admin)?.title ?? null
  await recordPulse(payload, user.id, page, parsed.data.active)
  return can(user, 'presence') ? loadTeamNow(payload, user.id) : null
}
