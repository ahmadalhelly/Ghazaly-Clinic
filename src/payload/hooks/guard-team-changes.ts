import { APIError, type CollectionBeforeChangeHook, type CollectionBeforeDeleteHook, type PayloadRequest } from 'payload'

import type { Permission } from '@/domain/permission'
import { cappedAccess, outlives } from '@/domain/temporary-access'
import type { User } from '@/payload-types'

import { canGrant, managesMember } from '../access/permissions'

const refuse = (message: string) => new APIError(message, 403, undefined, true)

type RoleRef = User['role']

const roleId = (role: RoleRef | undefined): number | null => (typeof role === 'object' && role !== null ? role.id : (role ?? null))

async function permissionsOf(req: PayloadRequest, role: RoleRef | undefined): Promise<Permission[]> {
  const id = roleId(role)
  if (id === null) return []
  const found = await req.payload.findByID({ collection: 'roles', id, depth: 0, overrideAccess: true, req, disableErrors: true })
  return found?.permissions ?? []
}

async function ownerCount(req: PayloadRequest): Promise<number> {
  const { totalDocs } = await req.payload.count({ collection: 'users', where: { isOwner: { equals: true } }, overrideAccess: true, req })
  return totalDocs
}

const MANAGER_LIMIT = 'ده المالك أو مدير زيك، فالمالك بس اللي يقدر يعدّله أو يمسحه.'

async function withRole(req: PayloadRequest, member: User) {
  return { ...member, role: { permissions: await permissionsOf(req, member.role) } }
}

const changesCredentials = (data: Partial<User>, member: User) =>
  Boolean(data.password) || (data.email !== undefined && data.email.trim().toLowerCase() !== member.email.toLowerCase())

const actsAsOwner = (req: PayloadRequest) => Boolean((req.user as User | null)?.isOwner)

// Field access already stops non-owners from touching the owner flag; this covers what a
// field rule can't see: the role being handed out and whom the change is made to.
export const guardTeamChanges: CollectionBeforeChangeHook<User> = async ({ data, originalDoc, operation, req }) => {
  if (operation === 'update' && originalDoc?.isOwner && data.isOwner === false && (await ownerCount(req)) <= 1) {
    throw refuse('ده آخر مالك للوحة. خلّي حد تاني مالك الأول، وبعدين شيل الصلاحية دي.')
  }

  const actor = req.user
  if (!actor || actsAsOwner(req)) return data

  const editingOther = operation === 'update' && originalDoc && originalDoc.id !== actor.id
  if (editingOther && !managesMember(actor, await withRole(req, originalDoc))) {
    throw refuse(MANAGER_LIMIT)
  }

  // Someone here for a while can't leave behind an account that stays after them.
  const giver = actor as User
  if (operation === 'create') data = { ...data, accessUntil: cappedAccess(data.accessUntil, giver) }
  const before = originalDoc?.accessUntil ?? null
  const after = data.accessUntil === undefined ? before : data.accessUntil
  if (operation === 'update' && after !== before && outlives({ accessUntil: after }, giver)) {
    throw refuse('حسابك مؤقت، فمينفعش تدي حد مدة أطول من مدتك.')
  }
  // Knowing the password of a longer account is the same as keeping one.
  if (editingOther && changesCredentials(data, originalDoc) && outlives(originalDoc, giver)) {
    throw refuse('حسابك مؤقت، فمينفعش تغيّر إيميل أو كلمة سر حساب مدته أطول منك.')
  }

  const roleChanged = data.role !== undefined && roleId(data.role) !== roleId(originalDoc?.role)
  if (roleChanged && !canGrant(actor, await permissionsOf(req, data.role))) {
    throw refuse('الدور ده فيه صلاحيات إنت معندكش، فالمالك بس اللي يقدر يديه.')
  }

  // A permission added for one member is handed out just like a role is: only by someone who holds it.
  const had = new Set(originalDoc?.extraPermissions ?? [])
  const added = (data.extraPermissions ?? []).filter((permission) => !had.has(permission))
  if (added.length > 0 && !canGrant(actor, added)) {
    throw refuse('فيه صلاحية زيادة إنت معندكش، فالمالك بس اللي يقدر يديها.')
  }
  return data
}

export const guardTeamDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const target = await req.payload.findByID({ collection: 'users', id, depth: 0, overrideAccess: true, req, disableErrors: true })
  if (!target) return
  if (target.isOwner && (await ownerCount(req)) <= 1) {
    throw refuse('ده آخر مالك للوحة، ومينفعش يتمسح.')
  }
  if (!actsAsOwner(req) && !managesMember(req.user, await withRole(req, target))) {
    throw refuse(MANAGER_LIMIT)
  }
}
