import type { Access, FieldAccess, PayloadRequest } from 'payload'

import type { Permission } from '@/domain/permission'

type StaffUser = {
  isOwner?: boolean | null
  role?: { permissions?: Permission[] | null } | number | string | null
}

function asStaff(user: PayloadRequest['user']): StaffUser | null {
  return user && user.collection === 'users' ? (user as StaffUser) : null
}

// The role relation is populated on the auth user (depth 1 via `defaultPopulate` on users),
// so an unpopulated id means the role was deleted and the user gets nothing.
export function can(user: PayloadRequest['user'], permission: Permission): boolean {
  const staff = asStaff(user)
  if (!staff) return false
  if (staff.isOwner) return true
  return typeof staff.role === 'object' && staff.role !== null && (staff.role.permissions ?? []).includes(permission)
}

export function canAny(user: PayloadRequest['user'], permissions: readonly Permission[]): boolean {
  return permissions.some((permission) => can(user, permission))
}

// A reports-only account (the doctor) has nothing to do on the operations overview, so it starts on the budget.
export function isReportsOnly(user: PayloadRequest['user']): boolean {
  return can(user, 'finance') && !can(user, 'bookings')
}

export const isStaff: Access = ({ req }) => asStaff(req.user) !== null

export const isOwner: Access = ({ req }) => asStaff(req.user)?.isOwner === true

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
