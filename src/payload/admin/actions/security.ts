'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { forgetTwoFactorPolicy, resetTwoFactor } from '@/features/two-factor/two-factor-service'
import type { User } from '@/payload-types'

import { canGrant, isOwnerUser } from '../../access/permissions'
import { currentSession, requireOwner, requirePermission } from '../session'

const member = z.object({ id: z.coerce.number().int().positive() })

// For someone who lost their phone: they set it up again on their next sign-in.
export async function resetMemberTwoFactor(formData: FormData): Promise<void> {
  const { payload, user } = await requirePermission('team')
  const { id } = member.parse({ id: formData.get('id') })
  const target = await payload.findByID({ collection: 'users', id, depth: 1, overrideAccess: true })
  const role = typeof target.role === 'object' ? target.role : null
  const allowed = isOwnerUser(user) || (!target.isOwner && canGrant(user, role?.permissions ?? []))
  if (!allowed) throw new Error('الحساب ده صلاحياته أكبر منك، فالمالك بس اللي يقدر يعمل كده')
  await resetTwoFactor(payload, id)
  revalidatePath(`${payload.config.routes.admin}/team`)
}

export async function setTwoFactorRequired(formData: FormData): Promise<void> {
  const { payload, user } = await requireOwner()
  const required = formData.get('required') === 'on'
  await payload.updateGlobal({ slug: 'security', data: { twoFactorRequired: required }, overrideAccess: false, user })
  forgetTwoFactorPolicy()
  revalidatePath(`${payload.config.routes.admin}/team`)
}

// For a lost or shared device: every session but this one has to sign in again.
export async function signOutOtherDevices(): Promise<void> {
  const { payload, user } = await currentSession()
  if (!user) return
  const sid = (user as { _sid?: string })._sid
  const stored = await payload.db.findOne<User>({ collection: 'users', where: { id: { equals: user.id } } })
  const kept = (stored?.sessions ?? []).filter((session) => session.id === sid)
  await payload.db.updateOne({ collection: 'users', id: user.id, data: { sessions: kept }, returning: false })
  revalidatePath(`${payload.config.routes.admin}/team`)
}
