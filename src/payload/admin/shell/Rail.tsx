import type { Payload, PayloadRequest, SanitizedPermissions, ServerProps } from 'payload'

import { Brand } from './Brand'
import { buildNav } from './nav-model'
import { RailFrame } from './RailFrame'

type StaffUser = {
  name?: string | null
  email?: string | null
  isOwner?: boolean | null
  role?: { name?: string | null } | number | null
}

function describe(user: PayloadRequest['user']) {
  const staff = (user ?? {}) as StaffUser
  const name = staff.name || staff.email || ''
  const role = staff.isOwner ? 'المالك · كل الصلاحيات' : typeof staff.role === 'object' && staff.role?.name ? staff.role.name : 'بدون دور'
  return { name, role, initial: name.trim().charAt(0) || '·' }
}

async function openDrafts(payload: Payload, user: PayloadRequest['user'], permissions: SanitizedPermissions) {
  if (!permissions.collections?.['booking-drafts']?.read) return undefined
  const { totalDocs } = await payload.count({
    collection: 'booking-drafts',
    where: { status: { equals: 'open' } },
    overrideAccess: false,
    user,
  })
  return totalDocs || undefined
}

export async function Rail({ payload, permissions, user }: ServerProps) {
  if (!permissions || !user) return null
  const adminRoute = payload.config.routes.admin
  const links = buildNav({ adminRoute, permissions, user }, { '/leads': await openDrafts(payload, user, permissions) })

  return (
    <RailFrame
      links={links}
      me={describe(user)}
      brand={<Brand href={adminRoute} />}
      accountHref={`${adminRoute}${payload.config.admin.routes.account}`}
      logoutHref={`${adminRoute}${payload.config.admin.routes.logout}`}
      adminRoute={adminRoute}
    />
  )
}
