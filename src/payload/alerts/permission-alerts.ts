import type { CollectionAfterChangeHook, Payload } from 'payload'

import { PERMISSION_LABELS, type Permission } from '@/domain/permission'
import { logger } from '@/lib/logger'

type RoleDoc = { id: number; permissions?: Permission[] | null }
type MemberDoc = {
  id: number
  isOwner?: boolean | null
  role?: number | RoleDoc | null
  revokedPermissions?: Permission[] | null
  extraPermissions?: Permission[] | null
}

export function grantedPermissions(before: readonly Permission[], after: readonly Permission[]): Permission[] {
  const had = new Set(before)
  return after.filter((permission) => !had.has(permission))
}

function usable(
  permissions: readonly Permission[] | null | undefined,
  revoked: readonly Permission[] | null | undefined,
  extra: readonly Permission[] | null | undefined = [],
): Permission[] {
  const blocked = new Set(revoked ?? [])
  return [...new Set([...(permissions ?? []), ...(extra ?? [])])].filter((permission) => !blocked.has(permission))
}

const sameList = (a: readonly Permission[] | null | undefined, b: readonly Permission[] | null | undefined) =>
  [...(a ?? [])].sort().join() === [...(b ?? [])].sort().join()

const roleId = (role: MemberDoc['role']) => (typeof role === 'object' && role !== null ? role.id : (role ?? null))

async function rolePermissions(payload: Payload, id: number | null): Promise<Permission[]> {
  if (id === null) return []
  const role = await payload.findByID({ collection: 'roles', id, depth: 0, overrideAccess: true, disableErrors: true })
  return (role?.permissions as Permission[] | null | undefined) ?? []
}

async function tell(payload: Payload, recipient: number, granted: Permission[]): Promise<void> {
  if (granted.length === 0) return
  const names = granted.map((permission) => PERMISSION_LABELS[permission]).join('، ')
  await payload.create({
    collection: 'alerts',
    data: { recipient, event: 'permissionsGranted', title: `اتضافتلك صلاحية جديدة: ${names}`.slice(0, 200), link: '/admin' },
    overrideAccess: true,
    context: { skipAudit: true },
  })
}

export const alertRoleMembers: CollectionAfterChangeHook<RoleDoc> = async ({ doc, previousDoc, operation, req }) => {
  if (operation !== 'update') return doc
  const granted = grantedPermissions(previousDoc?.permissions ?? [], doc.permissions ?? [])
  if (granted.length === 0) return doc
  try {
    const { docs } = await req.payload.find({
      collection: 'users',
      where: { role: { equals: doc.id } },
      limit: 500,
      depth: 0,
      overrideAccess: true,
      select: { isOwner: true, revokedPermissions: true, extraPermissions: true },
    })
    await Promise.all(
      (docs as MemberDoc[])
        .filter((member) => !member.isOwner)
        .map((member) =>
          // Someone who already had it added personally isn't told it's new.
          tell(req.payload, member.id, grantedPermissions(member.extraPermissions ?? [], usable(granted, member.revokedPermissions))),
        ),
    )
  } catch {
    logger.warn('could not deliver permission alerts', { role: doc.id })
  }
  return doc
}

export const alertMemberGrants: CollectionAfterChangeHook<MemberDoc> = async ({ doc, previousDoc, operation, req }) => {
  if (operation !== 'update' || doc.isOwner || req.user?.id === doc.id) return doc
  const before = roleId(previousDoc?.role)
  const after = roleId(doc.role)
  const sameRole = before === after
  const sameOverrides =
    sameList(previousDoc?.revokedPermissions, doc.revokedPermissions) && sameList(previousDoc?.extraPermissions, doc.extraPermissions)
  if (sameRole && sameOverrides) return doc
  try {
    const [had, has] = await Promise.all([rolePermissions(req.payload, before), sameRole ? null : rolePermissions(req.payload, after)])
    const granted = grantedPermissions(
      usable(had, previousDoc?.revokedPermissions, previousDoc?.extraPermissions),
      usable(has ?? had, doc.revokedPermissions, doc.extraPermissions),
    )
    await tell(req.payload, doc.id, granted)
  } catch {
    logger.warn('could not deliver a permission alert', { member: doc.id })
  }
  return doc
}
