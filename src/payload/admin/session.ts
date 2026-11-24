import config from '@payload-config'
import { headers } from 'next/headers'
import { getPayload, type Payload, type PayloadRequest } from 'payload'

import type { Permission } from '@/domain/permission'

import { can } from '../access/permissions'

// Server actions run outside Payload's request cycle, so each one re-authenticates from the cookie.
export async function requirePermission(permission: Permission): Promise<{ payload: Payload; user: PayloadRequest['user'] }> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!can(user, permission)) throw new Error('مش مسموح لك تعمل الخطوة دي')
  return { payload, user }
}
