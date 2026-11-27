import type { CollectionConfig } from 'payload'

import { allow } from '../access/permissions'

export const BackupRuns: CollectionConfig = {
  slug: 'backup-runs',
  labels: { singular: 'نسخة احتياطية', plural: 'سجل النسخ الاحتياطي' },
  admin: {
    group: 'الإعدادات',
    useAsTitle: 'startedAt',
    defaultColumns: ['kind', 'status', 'startedAt', 'destination', 'sizeBytes'],
    description: 'سجل النسخ الاحتياطية: النسخ اليومية على الخادم والنسخ اليدوية على Google Drive.',
  },
  // Written only by the server (manual backups and the daily cron report), never edited by hand.
  access: { read: allow('backups'), create: () => false, update: () => false, delete: () => false },
  defaultSort: '-startedAt',
  fields: [
    {
      name: 'kind',
      label: 'النوع',
      type: 'select',
      required: true,
      index: true,
      options: [
        { value: 'daily', label: 'يومية من السيرفر' },
        { value: 'manual', label: 'يدوي على Drive' },
      ],
    },
    {
      name: 'status',
      label: 'الحالة',
      type: 'select',
      required: true,
      index: true,
      options: [
        { value: 'running', label: 'شغالة' },
        { value: 'succeeded', label: 'نجحت' },
        { value: 'failed', label: 'فشلت' },
      ],
    },
    { name: 'startedAt', label: 'بدأت', type: 'date', required: true, index: true, admin: { date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'finishedAt', label: 'خلصت', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'destination', label: 'اتحفظت فين', type: 'text' },
    { name: 'sizeBytes', label: 'الحجم (بايت)', type: 'number' },
    { name: 'requestedBy', label: 'طلبها', type: 'relationship', relationTo: 'users' },
    { name: 'error', label: 'سبب الفشل', type: 'text' },
  ],
}
