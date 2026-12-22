import type { Access, CollectionConfig, FieldAccess, Where } from 'payload'

import { PERMISSION_LABELS, PERMISSIONS } from '@/domain/permission'
import { getEnv } from '@/lib/env'

import { allow, can, isOwnerUser } from '../access/permissions'
import { alertCredentialChange, noteCredentialChange } from '../alerts/credential-alerts'
import { alertMemberGrants } from '../alerts/permission-alerts'
import { confirmOwnCredentials } from '../hooks/confirm-own-credentials'
import { guardTeamChanges, guardTeamDelete } from '../hooks/guard-team-changes'
import { releaseMember } from '../hooks/release-member'
import { endSuspendedSessions, refuseSuspendedLogin } from '../hooks/suspend-member'

const nobody: FieldAccess = () => false

const ownerOnly: FieldAccess = ({ req }) => Boolean((req.user as { isOwner?: boolean } | null)?.isOwner)

// The first account is created signed out, so it has to be allowed to carry the owner flag the hook below sets.
const ownerOrFirstAccount: FieldAccess = async (args) => {
  if (ownerOnly(args)) return true
  const { totalDocs } = await args.req.payload.count({ collection: 'users', overrideAccess: true })
  return totalDocs === 0
}

// Team managers assign roles to others, never to themselves, so nobody can widen their own access.
const assignRole: FieldAccess = ({ req, id }) => can(req.user, 'team') && (id === undefined || req.user?.id !== id)

// Team managers edit the rest of the team, never an owner; everyone edits their own account.
const updateUsers: Access = ({ req, id }) => {
  const user = req.user as { id: number; isOwner?: boolean | null } | null
  if (!user) return false
  if (user.isOwner || (id !== undefined && user.id === id)) return true
  if (!can(req.user, 'team')) return false
  const editable: Where = { or: [{ id: { equals: user.id } }, { isOwner: { equals: false } }, { isOwner: { exists: false } }] }
  return editable
}

// Team managers remove the rest of the team; guardTeamDelete keeps owners, other managers and themselves out of reach.
const deleteUsers: Access = ({ req }) => {
  const user = req.user
  if (!user) return false
  if (isOwnerUser(user)) return true
  if (!can(user, 'team')) return false
  const removable: Where = { and: [{ id: { not_equals: user.id } }, { or: [{ isOwner: { equals: false } }, { isOwner: { exists: false } }] }] }
  return removable
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'مستخدم', plural: 'المستخدمين' },
  auth: {
    // A month without use, renewed daily by the proxy while the device keeps opening the dashboard
    // (renew-session.ts). The two-step check is tied to the session, so an active device never asks again.
    tokenExpiration: 60 * 60 * 24 * 30,
    // Limited per device in the login route instead: a per-account lock lets anyone who knows an email lock its owner out.
    maxLoginAttempts: 0,
    useSessions: true,
    // Lax keeps the session when the panel is opened from a link in WhatsApp or the app, and still withholds it from cross-site posts.
    cookies: { sameSite: 'Lax', secure: getEnv().SITE_URL.startsWith('https://') },
  },
  admin: {
    useAsTitle: 'name',
    group: 'الفريق',
    defaultColumns: ['name', 'email', 'role', 'isOwner'],
    // Pause sits in the same menu as delete, right after it.
    components: { edit: { SaveButton: '@/payload/admin/components/MemberActions#MemberActions' } },
  },
  defaultPopulate: { name: true, email: true, role: true, revokedPermissions: true, extraPermissions: true, isOwner: true },
  access: {
    read: ({ req }) => (req.user ? (allow('team')({ req }) ? true : { id: { equals: req.user.id } }) : false),
    create: allow('team'),
    update: updateUsers,
    delete: deleteUsers,
  },
  hooks: {
    beforeDelete: [guardTeamDelete, releaseMember],
    beforeLogin: [refuseSuspendedLogin],
    afterChange: [alertMemberGrants, alertCredentialChange, endSuspendedSessions],
    beforeChange: [
      confirmOwnCredentials,
      guardTeamChanges,
      noteCredentialChange,
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data
        // The first account on a fresh install becomes the owner, so the clinic can never lock itself out.
        const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
        return totalDocs === 0 ? { ...data, isOwner: true } : data
      },
    ],
  },
  fields: [
    {
      name: 'currentPassword',
      label: 'كلمة السر الحالية',
      type: 'text',
      virtual: true,
      admin: {
        condition: (data, _siblingData, { user }) => Boolean(data?.id) && user?.id === data?.id,
        description: 'مطلوبة بس لو هتغيّر إيميلك أو كلمة السر.',
        components: { Field: '@/payload/admin/components/CurrentPasswordField#CurrentPasswordField' },
      },
    },
    { name: 'name', label: 'الاسم', type: 'text', required: true },
    {
      name: 'profilePhoto',
      type: 'ui',
      admin: {
        condition: (data) => Boolean(data?.id),
        components: { Field: '@/payload/admin/components/ProfilePhotoField#ProfilePhotoField' },
      },
    },
    {
      // A small re-encoded WebP set only by the profile photo action and served by /api/staff-photo.
      name: 'photo',
      type: 'text',
      access: { read: nobody, create: nobody, update: nobody },
      admin: { hidden: true },
    },
    { name: 'photoAt', type: 'date', access: { create: nobody, update: nobody }, admin: { hidden: true } },
    {
      name: 'role',
      label: 'الدور',
      type: 'relationship',
      relationTo: 'roles',
      access: { create: assignRole, update: assignRole },
      maxDepth: 1,
    },
    {
      name: 'revokedPermissions',
      label: 'صلاحيات مسحوبة من الدور',
      type: 'select',
      hasMany: true,
      options: PERMISSIONS.map((value) => ({ value, label: PERMISSION_LABELS[value] })),
      access: { create: assignRole, update: assignRole },
      admin: {
        description: 'تُستثنى هذه الصلاحيات لهذا العضو فقط، ويبقى الدور كما هو لبقية الفريق.',
        components: {
          Field: {
            path: '@/payload/admin/components/PermissionPicker#PermissionPicker',
            clientProps: { pickedTitle: 'المسحوبة منه', restTitle: 'باقية معاه', fromRole: true },
          },
        },
      },
    },
    {
      // What this one member gets on top of their role, without changing the role for the rest of the team.
      name: 'extraPermissions',
      label: 'صلاحيات زيادة على الدور',
      type: 'select',
      hasMany: true,
      options: PERMISSIONS.map((value) => ({ value, label: PERMISSION_LABELS[value] })),
      access: { create: assignRole, update: assignRole },
      admin: {
        description: 'تتضاف لهذا العضو فقط فوق صلاحيات دوره، ويبقى الدور كما هو لبقية الفريق.',
        components: {
          Field: {
            path: '@/payload/admin/components/PermissionPicker#PermissionPicker',
            clientProps: { pickedTitle: 'متضافة له', restTitle: 'ممكن تضيفها', beyondRole: true },
          },
        },
      },
    },
    {
      // A paused member keeps their account, payslips and history, but can't sign in until they're turned back on.
      name: 'suspended',
      label: 'الحساب موقوف',
      type: 'checkbox',
      defaultValue: false,
      access: { create: nobody, update: assignRole },
      admin: {
        position: 'sidebar',
        readOnly: true,
        condition: (data) => data?.suspended === true,
        description: 'مش بيقدر يدخل اللوحة لحد ما تشغّله تاني من قايمة النقط التلاتة.',
      },
    },
    {
      name: 'accessUntil',
      label: 'حساب مؤقت لحد',
      type: 'date',
      access: { create: assignRole, update: assignRole },
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        condition: (data) => data?.isOwner !== true,
        description: 'فاضي = حساب دائم. لما الميعاد ييجي بيخرج من اللوحة لوحده ومش بيقدر يدخل، ولو مدّيت الميعاد بيرجع يشتغل.',
      },
    },
    {
      name: 'isOwner',
      label: 'مالك (كل الصلاحيات)',
      type: 'checkbox',
      defaultValue: false,
      access: { create: ownerOrFirstAccount, update: ownerOnly },
      admin: { position: 'sidebar', description: 'المالك بس اللي يقدر يدي الصلاحية دي أو يشيلها، وآخر مالك محمي.' },
    },
    {
      // Written only by the two-step sign-in pages with overrideAccess; never readable through the API.
      name: 'twoFactor',
      type: 'group',
      access: { read: nobody, create: nobody, update: nobody },
      admin: { hidden: true },
      fields: [
        { name: 'secret', type: 'text' },
        { name: 'pendingSecret', type: 'text' },
        { name: 'enabledAt', type: 'date' },
        { name: 'lastStep', type: 'number' },
        { name: 'recoveryCodes', type: 'json' },
        { name: 'verifiedSessions', type: 'json' },
        { name: 'wrongCodes', type: 'number' },
        { name: 'lockedUntil', type: 'date' },
      ],
    },
    {
      name: 'invite',
      label: 'اتعمل من دعوة',
      type: 'relationship',
      relationTo: 'invites',
      access: { create: () => false, update: () => false },
      admin: { position: 'sidebar', readOnly: true },
    },
  ],
}
