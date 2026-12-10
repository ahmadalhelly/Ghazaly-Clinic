import type { CollectionConfig } from 'payload'

import { CHANNEL_LABEL, CHANNELS, DEVICE_LABEL, DEVICES, VISIT_KINDS } from '@/domain/visit'

// Written in batches straight to the table by payload/visits and read through SQL aggregates on the stats page.
// No IP, cookie or user agent is stored: `visitor` is a hash whose salt changes every day.
export const Visits: CollectionConfig = {
  slug: 'visits',
  labels: { singular: 'زيارة', plural: 'الزيارات' },
  admin: { group: 'التسويق', hidden: true },
  access: { read: () => false, create: () => false, update: () => false, delete: () => false },
  timestamps: true,
  fields: [
    { name: 'kind', type: 'select', required: true, options: VISIT_KINDS.map((value) => ({ value, label: value })) },
    { name: 'path', type: 'text', required: true },
    { name: 'specialty', type: 'relationship', relationTo: 'procedure-categories', index: true },
    { name: 'visitor', type: 'text', required: true, index: true },
    { name: 'channel', type: 'select', options: CHANNELS.map((value) => ({ value, label: CHANNEL_LABEL[value] })) },
    { name: 'source', type: 'text' },
    { name: 'campaign', type: 'text' },
    { name: 'device', type: 'select', required: true, options: DEVICES.map((value) => ({ value, label: DEVICE_LABEL[value] })) },
  ],
}
