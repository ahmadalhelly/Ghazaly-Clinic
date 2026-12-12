import type { CollectionConfig } from 'payload'

// One row per team member, kept by the panel's pulse. Nobody edits it; the team list reads it on the server.
export const StaffPresence: CollectionConfig = {
  slug: 'staff-presence',
  labels: { singular: 'تواجد', plural: 'تواجد الفريق' },
  admin: { hidden: true },
  access: { read: () => false, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'member', type: 'relationship', relationTo: 'users', unique: true, index: true },
    { name: 'page', type: 'text' },
    { name: 'seenAt', type: 'date' },
    { name: 'activeAt', type: 'date' },
    { name: 'firstSeenAt', type: 'date' },
  ],
}
