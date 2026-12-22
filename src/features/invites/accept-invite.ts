import config from '@payload-config'
import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import { getPayload, type Payload } from 'payload'
import { z } from 'zod'

import { accessEnded } from '@/domain/temporary-access'
import { notifyTeam } from '@/payload/alerts/notify-team'

import { hashInviteToken, inviteToken } from './invite-token'

export type OpenInvite = { id: number; label: string; roleName: string; accessUntil: string | null }

export const newAccount = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().email().max(200),
    password: z.string().min(10).max(200),
    confirm: z.string().max(200),
  })
  .strict()
  .refine((form) => form.password === form.confirm, { path: ['confirm'] })

export type NewAccount = z.infer<typeof newAccount>

export type AcceptResult = { ok: true } | { ok: false; reason: 'closed' | 'taken' }

function isOpen(invite: {
  active?: boolean | null
  expiresAt?: string | null
  accessUntil?: string | null
  maxUses?: number | null
  uses?: number | null
}): boolean {
  if (!invite.active || accessEnded(invite)) return false
  if (invite.expiresAt && new Date(invite.expiresAt) <= new Date()) return false
  return !invite.maxUses || (invite.uses ?? 0) < invite.maxUses
}

async function findByToken(payload: Payload, token: string) {
  if (!inviteToken.safeParse(token).success) return null
  const { docs } = await payload.find({
    collection: 'invites',
    where: { tokenHash: { equals: hashInviteToken(token) } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  return docs[0] ?? null
}

export async function findOpenInvite(token: string): Promise<OpenInvite | null> {
  const payload = await getPayload({ config })
  const invite = await findByToken(payload, token)
  if (!invite || !isOpen(invite) || typeof invite.role !== 'object' || !invite.role) return null
  return { id: invite.id, label: invite.label, roleName: invite.role.name, accessUntil: invite.accessUntil ?? null }
}

// One conditional UPDATE, so two people opening the same single-use link can't both get in.
async function claimSeat(payload: Payload, id: number): Promise<boolean> {
  const { drizzle } = payload.db as unknown as PostgresAdapter
  const { rows } = await drizzle.execute(sql`
    update invites set uses = uses + 1
    where id = ${id} and active
      and (expires_at is null or expires_at > now())
      and (access_until is null or access_until > now())
      and (max_uses is null or uses < max_uses)
    returning id`)
  return rows.length === 1
}

async function releaseSeat(payload: Payload, id: number): Promise<void> {
  const { drizzle } = payload.db as unknown as PostgresAdapter
  await drizzle.execute(sql`update invites set uses = greatest(uses - 1, 0) where id = ${id}`)
}

export async function acceptInvite(token: string, account: NewAccount): Promise<AcceptResult> {
  const payload = await getPayload({ config })
  const invite = await findByToken(payload, token)
  if (!invite || !isOpen(invite) || !invite.role) return { ok: false, reason: 'closed' }

  const { totalDocs: taken } = await payload.count({ collection: 'users', where: { email: { equals: account.email } }, overrideAccess: true })
  if (taken > 0) return { ok: false, reason: 'taken' }
  if (!(await claimSeat(payload, invite.id))) return { ok: false, reason: 'closed' }

  const role = typeof invite.role === 'object' ? invite.role.id : invite.role
  try {
    await payload.create({
      collection: 'users',
      data: {
        name: account.name,
        email: account.email,
        password: account.password,
        role,
        isOwner: false,
        accessUntil: invite.accessUntil,
        invite: invite.id,
      },
      overrideAccess: true,
    })
  } catch (error) {
    await releaseSeat(payload, invite.id)
    throw error
  }
  await notifyTeam(payload, 'inviteJoined', { title: `${account.name} عمل حساب من دعوة «${invite.label}»`, link: '/admin/team' })
  return { ok: true }
}
