import type { CollectionConfig } from 'payload'

import { isOwner } from '../access/permissions'

export const Deployments: CollectionConfig = {
  slug: 'deployments',
  labels: { singular: 'تحديث', plural: 'سجل تحديثات الموقع' },
  admin: { group: 'الإعدادات', useAsTitle: 'tag', defaultColumns: ['kind', 'status', 'tag', 'createdAt'], hidden: true },
  // Rows are written by the update page and by deploy/update.sh through the internal endpoints.
  access: { read: isOwner, create: () => false, update: () => false, delete: () => false },
  defaultSort: '-createdAt',
  fields: [
    {
      name: 'kind',
      label: 'النوع',
      type: 'select',
      required: true,
      options: [
        { value: 'update', label: 'تحديث' },
        { value: 'rollback', label: 'رجوع لنسخة سابقة' },
      ],
    },
    {
      name: 'status',
      label: 'الحالة',
      type: 'select',
      required: true,
      index: true,
      options: [
        { value: 'pending', label: 'مستني السيرفر' },
        { value: 'running', label: 'شغال' },
        { value: 'succeeded', label: 'نجح' },
        { value: 'failed', label: 'فشل' },
      ],
    },
    { name: 'tag', label: 'النسخة', type: 'text', required: true },
    { name: 'fromTag', label: 'كانت', type: 'text' },
    { name: 'title', label: 'آخر تعديل فيها', type: 'text' },
    { name: 'requestedBy', label: 'طلبه', type: 'relationship', relationTo: 'users' },
    { name: 'startedAt', label: 'بدأ', type: 'date' },
    { name: 'finishedAt', label: 'خلص', type: 'date' },
    { name: 'error', label: 'سبب الفشل', type: 'text' },
  ],
}
