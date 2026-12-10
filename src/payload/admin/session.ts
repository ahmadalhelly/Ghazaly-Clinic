import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload, type Payload, type PayloadRequest } from 'payload'

import type { Permission } from '@/domain/permission'

import { can, isOwnerUser } from '../access/permissions'

type Session = { payload: Payload; user: PayloadRequest['user'] }

// Server actions run outside Payload's request cycle, so each one re-authenticates from the cookie.
export async function currentSession(): Promise<Session> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) throw new Error('سجّل دخول الأول')
  return { payload, user }
}

export async function requirePermission(permission: Permission): Promise<Session> {
  const session = await currentSession()
  if (!can(session.user, permission)) throw new Error('مش مسموح لك تعمل الخطوة دي')
  return session
}

export async function requireOwner(): Promise<Session> {
  const session = await currentSession()
  if (!isOwnerUser(session.user)) throw new Error('الخطوة دي للمالك بس')
  return session
}
