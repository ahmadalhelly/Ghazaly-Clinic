import type { CollectionConfig } from 'payload'

import { allow } from '../access/permissions'

export const AuditEntries: CollectionConfig = {
  slug: 'audit-entries',
  labels: { singular: 'تعديل', plural: 'سجل التعديلات' },
  admin: { group: 'الفريق', hidden: true },
  // Written only by the change hooks in hooks/record-change.ts.
  access: { read: allow('team'), create: () => false, update: () => false, delete: () => false },
  defaultSort: '-createdAt',
  fields: [
    { name: 'user', type: 'relationship', relationTo: 'users', index: true },
    {
      name: 'operation',
      type: 'select',
      required: true,
      options: [
        { value: 'create', label: 'أضاف' },
        { value: 'update', label: 'عدّل' },
        { value: 'publish', label: 'نشر' },
        { value: 'delete', label: 'مسح' },
      ],
    },
    { name: 'target', type: 'text', required: true, index: true },
    { name: 'targetLabel', type: 'text' },
    { name: 'docId', type: 'text' },
    { name: 'docTitle', type: 'text' },
    { name: 'fields', type: 'json' },
  ],
}
