'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { outlives } from '@/domain/temporary-access'
import { forgetTwoFactorPolicy, resetTwoFactor } from '@/features/two-factor/two-factor-service'
import { getEnv } from '@/lib/env'
import type { User } from '@/payload-types'

import { notifyTeam } from '../../alerts/notify-team'

import { canManageMember } from '../member-access'
import { currentSession, requireOwner, requirePermission } from '../session'

const member = z.object({ id: z.coerce.number().int().positive() })

const RESET_LINK_MS = 2 * 60 * 60 * 1000

class Refused extends Error {}

async function manageableMember(id: number) {
  const { payload, user } = await requirePermission('team')
  if (!user) throw new Refused('سجّل دخول الأول')
  const target = await canManageMember(payload, user, id)
  if (!target) throw new Refused('ده المالك أو مدير زيك، فالمالك بس اللي يقدر يعمل كده')
  return { payload, user, target }
}

// For someone who lost their phone: they set it up again on their next sign-in.
export async function resetMemberTwoFactor(formData: FormData): Promise<void> {
  const { id } = member.parse({ id: formData.get('id') })
  const { payload } = await manageableMember(id)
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

export type ResetLinkResult = { link: string } | { error: string }

// The server sends no email, so whoever manages the team hands the member a one-time link instead.
// Their second step still applies after the new password, so the link alone never opens the account.
export async function createPasswordResetLink(memberId: number): Promise<ResetLinkResult> {
  const parsed = member.safeParse({ id: memberId })
  if (!parsed.success) return { error: 'الحساب ده مش موجود' }
  try {
    const { payload, user, target } = await manageableMember(parsed.data.id)
    if (target.id === user.id) return { error: 'غيّر كلمة السر بتاعتك من صفحة حسابك' }
    if (outlives(target, user)) return { error: 'حسابك مؤقت، فالمالك أو مدير دايم بس اللي يقدر يعمل الرابط ده' }
    const token = await payload.forgotPassword({ collection: 'users', data: { email: target.email }, disableEmail: true, expiration: RESET_LINK_MS })
    if (!token) return { error: 'معرفناش نعمل الرابط، جرّب تاني' }
    await notifyTeam(payload, 'credentialsChanged', {
      title: `اتعمل رابط تغيير كلمة سر لـ ${target.name} من حساب ${user.name}`,
      link: '/admin/team',
      except: user.id,
    })
    return { link: `${getEnv().SITE_URL}${payload.config.routes.admin}/reset/${token}` }
  } catch (error) {
    return { error: error instanceof Refused ? error.message : 'معرفناش نعمل الرابط، جرّب تاني' }
  }
}

export type SuspendResult = { ok: true } | { error: string }

const suspendInput = z.object({ id: z.coerce.number().int().positive(), suspended: z.boolean() })

// Pausing keeps the account and its history; only the owner and team managers do it, and never to themselves or an owner they don't manage.
export async function setMemberSuspended(raw: unknown): Promise<SuspendResult> {
  const parsed = suspendInput.safeParse(raw)
  if (!parsed.success) return { error: 'البيانات اللي اتبعتت مش مظبوطة' }
  try {
    const { payload, user, target } = await manageableMember(parsed.data.id)
    if (target.id === user.id) return { error: 'مينفعش توقف حسابك انت' }
    await payload.update({ collection: 'users', id: target.id, data: { suspended: parsed.data.suspended }, overrideAccess: false, user })
    await notifyTeam(payload, 'credentialsChanged', {
      title: `${parsed.data.suspended ? 'اتوقف' : 'اتشغّل تاني'} حساب ${target.name} من حساب ${user.name}`,
      link: '/admin/team',
      except: user.id,
    })
    revalidatePath(`${payload.config.routes.admin}/team`)
    return { ok: true }
  } catch (error) {
    return { error: error instanceof Refused ? error.message : 'ما اتحفظش، جرّب تاني' }
  }
}

// Deleting goes through the same rules as Payload's own delete (who may delete users), plus: never your own account.
export async function deleteMember(raw: unknown): Promise<SuspendResult> {
  const parsed = member.safeParse(raw)
  if (!parsed.success) return { error: 'البيانات اللي اتبعتت مش مظبوطة' }
  try {
    const { payload, user, target } = await manageableMember(parsed.data.id)
    if (target.id === user.id) return { error: 'مينفعش تحذف حسابك انت' }
    await payload.delete({ collection: 'users', id: target.id, overrideAccess: false, user })
    await notifyTeam(payload, 'credentialsChanged', {
      title: `اتحذف حساب ${target.name} من حساب ${user.name}`,
      link: '/admin/team',
      except: user.id,
    })
    revalidatePath(`${payload.config.routes.admin}/team`)
    return { ok: true }
  } catch (error) {
    return { error: error instanceof Refused ? error.message : 'ما اتحذفش، جرّب تاني' }
  }
}
