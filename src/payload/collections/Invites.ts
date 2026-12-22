import { APIError, type CollectionBeforeChangeHook, type CollectionConfig, type FieldAccess } from 'payload'

import { hashInviteToken, newInviteToken } from '@/features/invites/invite-token'
import { cappedAccess } from '@/domain/temporary-access'
import { encrypt } from '@/lib/secrets'
import type { Invite, User } from '@/payload-types'

import { allow, canGrant } from '../access/permissions'

const nobody: FieldAccess = () => false

const issueToken: CollectionBeforeChangeHook<Invite> = async ({ data, originalDoc, operation, req }) => {
  if (req.user && (operation === 'create' || data.role !== undefined)) {
    const roleId = typeof data.role === 'object' && data.role !== null ? data.role.id : data.role
    const role = roleId
      ? await req.payload.findByID({ collection: 'roles', id: roleId, depth: 0, overrideAccess: true, req, disableErrors: true })
      : null
    if (!role) throw new APIError('اختار دور للدعوة.', 400, undefined, true)
    if (!canGrant(req.user, role.permissions ?? [])) {
      throw new APIError('الدور ده فيه صلاحيات إنت معندكش، فالمالك بس اللي يقدر يعمل دعوة بيه.', 403, undefined, true)
    }
  }
  const giver = req.user?.collection === 'users' ? (req.user as User) : null
  const accessUntil = data.accessUntil === undefined ? originalDoc?.accessUntil : data.accessUntil
  const expiresAt = data.expiresAt === undefined ? originalDoc?.expiresAt : data.expiresAt
  data = { ...data, accessUntil: cappedAccess(accessUntil, giver), expiresAt: cappedAccess(expiresAt, giver) }
  if (operation !== 'create') return data
  const token = newInviteToken()
  return { ...data, uses: 0, tokenHash: hashInviteToken(token), sealedToken: encrypt(token, req.payload.secret), createdBy: req.user?.id }
}

export const Invites: CollectionConfig = {
  slug: 'invites',
  labels: { singular: 'دعوة', plural: 'روابط الدعوة' },
  admin: { useAsTitle: 'label', group: 'الفريق', defaultColumns: ['label', 'role', 'uses', 'maxUses', 'expiresAt', 'active'] },
  access: { read: allow('team'), create: allow('team'), update: allow('team'), delete: allow('team') },
  defaultSort: '-createdAt',
  hooks: { beforeChange: [issueToken] },
  fields: [
    { name: 'label', label: 'الدعوة لمين', type: 'text', required: true, maxLength: 80 },
    // Optional in the database so deleting a role only closes its invites instead of failing.
    { name: 'role', label: 'الدور', type: 'relationship', relationTo: 'roles' },
    { name: 'maxUses', label: 'عدد مرات الاستخدام', type: 'number', min: 1, max: 100, admin: { description: 'فاضي = من غير حد.' } },
    {
      name: 'expiresAt',
      label: 'تنتهي يوم',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' }, description: 'فاضي = مالهاش تاريخ انتهاء.' },
    },
    {
      name: 'accessUntil',
      label: 'الحساب مؤقت لحد',
      type: 'date',
      admin: { date: { pickerAppearance: 'dayAndTime' }, description: 'فاضي = اللي يدخل من الدعوة حسابه دائم.' },
    },
    { name: 'active', label: 'شغالة', type: 'checkbox', defaultValue: true, index: true },
    { name: 'uses', label: 'اتستخدمت', type: 'number', defaultValue: 0, access: { create: nobody, update: nobody }, admin: { readOnly: true } },
    {
      name: 'createdBy',
      label: 'عملها',
      type: 'relationship',
      relationTo: 'users',
      access: { create: nobody, update: nobody },
      admin: { readOnly: true },
    },
    { name: 'tokenHash', type: 'text', unique: true, index: true, access: { read: nobody, create: nobody, update: nobody }, admin: { hidden: true } },
    { name: 'sealedToken', type: 'text', access: { read: nobody, create: nobody, update: nobody }, admin: { hidden: true } },
  ],
}
