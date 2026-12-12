import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, Payload } from 'payload'

import type { User } from '@/payload-types'

import { notifyTeam } from './notify-team'

type CredentialChange = { email: boolean; password: boolean }

const CONTEXT_KEY = 'credentialChange'

function describe(change: CredentialChange, name: string): string {
  if (change.email && change.password) return `اتغيّر إيميل وكلمة سر ${name}`
  return change.email ? `اتغيّر إيميل ${name}` : `اتغيّرت كلمة سر ${name}`
}

export const noteCredentialChange: CollectionBeforeChangeHook<User> = ({ data, originalDoc, operation, context }) => {
  if (operation !== 'update' || !originalDoc) return data
  const incoming = data as Partial<User> & { password?: unknown }
  const change: CredentialChange = {
    email: typeof incoming.email === 'string' && incoming.email.trim().toLowerCase() !== originalDoc.email.toLowerCase(),
    password: typeof incoming.password === 'string' && incoming.password !== '',
  }
  if (change.email || change.password) context[CONTEXT_KEY] = change
  return data
}

// Owners hear about every email or password change, so a taken-over account is noticed the same day.
export const alertCredentialChange: CollectionAfterChangeHook<User> = async ({ doc, context, req }) => {
  const change = context[CONTEXT_KEY] as CredentialChange | undefined
  if (!change) return doc
  const actor = req.user?.collection === 'users' ? req.user : null
  const byOther = actor && actor.id !== doc.id ? ` من حساب ${actor.name}` : ''
  await notifyTeam(req.payload, 'credentialsChanged', { title: `${describe(change, doc.name)}${byOther}`, link: '/admin/team', except: actor?.id })
  return doc
}

export async function alertPasswordReset(payload: Payload, member: Pick<User, 'id' | 'name'>): Promise<void> {
  await notifyTeam(payload, 'credentialsChanged', { title: `اتغيّرت كلمة سر ${member.name} من رابط التغيير`, link: '/admin/team', except: member.id })
}

export async function alertAccountLocked(payload: Payload, member: Pick<User, 'id' | 'name'>, reason: 'password' | 'twoFactor'): Promise<void> {
  const title =
    reason === 'twoFactor'
      ? `حساب ${member.name} اتقفل ربع ساعة بعد 10 أكواد تحقق غلط`
      : `الدخول بكلمة السر على حساب ${member.name} اتقفل ربع ساعة من محاولات غلط كتير`
  await notifyTeam(payload, 'accountLocked', { title, link: '/admin/activity' })
}
