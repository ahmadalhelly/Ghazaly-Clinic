import type { Access, CollectionConfig } from 'payload'

import { ALERT_EVENT_LABELS, ALERT_EVENTS, PERSONAL_ALERT_EVENTS, PERSONAL_ALERT_LABELS } from '@/domain/alert'

const ownAlerts: Access = ({ req }) => (req.user ? { recipient: { equals: req.user.id } } : false)

export const Alerts: CollectionConfig = {
  slug: 'alerts',
  labels: { singular: 'تنبيه', plural: 'التنبيهات' },
  admin: { hidden: true },
  // Created by the server for each recipient; a user only ever sees and marks their own.
  access: { read: ownAlerts, create: () => false, update: ownAlerts, delete: () => false },
  defaultSort: '-createdAt',
  fields: [
    { name: 'recipient', type: 'relationship', relationTo: 'users', required: true, index: true },
    {
      name: 'event',
      type: 'select',
      required: true,
      options: [
        ...ALERT_EVENTS.map((value) => ({ value, label: ALERT_EVENT_LABELS[value] })),
        ...PERSONAL_ALERT_EVENTS.map((value) => ({ value, label: PERSONAL_ALERT_LABELS[value] })),
      ],
    },
    { name: 'title', type: 'text', required: true },
    { name: 'link', type: 'text' },
    { name: 'readAt', type: 'date', index: true },
  ],
}
