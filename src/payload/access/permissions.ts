import type { Access, FieldAccess, PayloadRequest } from 'payload'

import type { Permission } from '@/domain/permission'
import { accessEnded } from '@/domain/temporary-access'

type StaffUser = {
  isOwner?: boolean | null
  role?: { permissions?: Permission[] | null } | number | string | null
  revokedPermissions?: Permission[] | null
  extraPermissions?: Permission[] | null
  suspended?: boolean | null
  accessUntil?: string | null
}

// A paused member, or a temporary one whose time is up, holds nothing even on a session that is still open.
function asStaff(user: PayloadRequest['user']): StaffUser | null {
  if (!user || user.collection !== 'users') return null
  const staff = user as StaffUser
  return staff.suspended || accessEnded(staff) ? null : staff
}

// A member gets their role's permissions minus the ones taken from them personally, plus the ones added for them alone.
// A member with no role holds nothing, extras included, so deleting a role still shuts its members out.
export function effectivePermissions(member: StaffUser): Permission[] {
  if (typeof member.role !== 'object' || member.role === null) return []
  const revoked = new Set(member.revokedPermissions ?? [])
  const held = new Set([...(member.role.permissions ?? []), ...(member.extraPermissions ?? [])])
  return [...held].filter((permission) => !revoked.has(permission))
}

// The role relation is populated on the auth user (depth 1 via `defaultPopulate` on users),
// so an unpopulated id means the role was deleted and the user gets nothing.
export function can(user: PayloadRequest['user'], permission: Permission): boolean {
  const staff = asStaff(user)
  if (!staff) return false
  if (staff.isOwner) return true
  return effectivePermissions(staff).includes(permission)
}

export function canAny(user: PayloadRequest['user'], permissions: readonly Permission[]): boolean {
  return permissions.some((permission) => can(user, permission))
}

export const REPORT_PERMISSIONS = ['performance', 'finance'] as const satisfies readonly Permission[]

// A reports-only account (the doctor) has nothing to do on the operations overview, so it starts on its reports.
export function isReportsOnly(user: PayloadRequest['user']): boolean {
  return canAny(user, REPORT_PERMISSIONS) && !can(user, 'bookings')
}

export function grantedPermissions(user: PayloadRequest['user']): Permission[] {
  const staff = asStaff(user)
  return staff ? effectivePermissions(staff) : []
}

// Nobody hands out access they don't hold themselves; the owner holds everything.
export function canGrant(user: PayloadRequest['user'], permissions: readonly Permission[]): boolean {
  if (asStaff(user)?.isOwner) return true
  const own = new Set(grantedPermissions(user))
  return permissions.every((permission) => own.has(permission))
}

type Member = { id: number | string; isOwner?: boolean | null } & Pick<StaffUser, 'role' | 'revokedPermissions' | 'extraPermissions'>

// Owners manage everyone. A team manager manages the rest of the team, but never an owner,
// another manager or themselves, and nobody holding access the manager couldn't hand out.
export function managesMember(user: PayloadRequest['user'], target: Member): boolean {
  const actor = asStaff(user)
  if (!actor || !user) return false
  if (actor.isOwner) return true
  if (!can(user, 'team') || target.isOwner || String(target.id) === String(user.id)) return false
  const held = effectivePermissions(target)
  return !held.includes('team') && canGrant(user, held)
}

export const isStaff: Access = ({ req }) => asStaff(req.user) !== null

export const isOwnerUser = (user: PayloadRequest['user']): boolean => asStaff(user)?.isOwner === true

export const isOwner: Access = ({ req }) => isOwnerUser(req.user)

export function allow(permission: Permission): Access {
  return ({ req }) => can(req.user, permission)
}

export function allowField(permission: Permission): FieldAccess {
  return ({ req }) => can(req.user, permission)
}

export const publishedOrStaff: Access = ({ req }) => {
  if (asStaff(req.user)) return true
  return { _status: { equals: 'published' } }
}
