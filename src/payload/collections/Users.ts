import type { CollectionConfig, FieldAccess } from 'payload'

import { getEnv } from '@/lib/env'

import { allow, can, isOwner } from '../access/permissions'

const ownerOnly: FieldAccess = ({ req }) => Boolean((req.user as { isOwner?: boolean } | null)?.isOwner)

// The first account is created signed out, so it has to be allowed to carry the owner flag the hook below sets.
const ownerOrFirstAccount: FieldAccess = async (args) => {
  if (ownerOnly(args)) return true
  const { totalDocs } = await args.req.payload.count({ collection: 'users', overrideAccess: true })
  return totalDocs === 0
}

// Team managers assign roles to others, never to themselves, so nobody can widen their own access.
const assignRole: FieldAccess = ({ req, id }) => can(req.user, 'team') && (id === undefined || req.user?.id !== id)

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'مستخدم', plural: 'المستخدمين' },
  auth: {
    tokenExpiration: 60 * 60 * 8,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    useSessions: true,
    cookies: { sameSite: 'Strict', secure: getEnv().SITE_URL.startsWith('https://') },
  },
  admin: { useAsTitle: 'name', group: 'الفريق', defaultColumns: ['name', 'email', 'role', 'isOwner'] },
  defaultPopulate: { name: true, email: true, role: true, isOwner: true },
  access: {
    read: ({ req }) => (req.user ? (allow('team')({ req }) ? true : { id: { equals: req.user.id } }) : false),
    create: allow('team'),
    update: ({ req, id }) => allow('team')({ req }) || req.user?.id === id,
    delete: isOwner,
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data
        // The first account on a fresh install becomes the owner, so the clinic can never lock itself out.
        const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
        return totalDocs === 0 ? { ...data, isOwner: true } : data
      },
    ],
  },
  fields: [
    { name: 'name', label: 'الاسم', type: 'text', required: true },
    {
      name: 'role',
      label: 'الدور',
      type: 'relationship',
      relationTo: 'roles',
      access: { create: assignRole, update: assignRole },
      maxDepth: 1,
    },
    {
      name: 'isOwner',
      label: 'مالك (كل الصلاحيات)',
      type: 'checkbox',
      defaultValue: false,
      access: { create: ownerOrFirstAccount, update: ownerOnly },
      admin: { position: 'sidebar' },
    },
  ],
}
