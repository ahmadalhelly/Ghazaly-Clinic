import type { CollectionConfig } from 'payload'

import { allow } from '../access/permissions'

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

// How the owner settled a patient entered twice by two moderators; the key is the copies' Notion page ids.
export const CaseDecisions: CollectionConfig = {
  slug: 'case-decisions',
  labels: { singular: 'قرار حالة مكررة', plural: 'قرارات الحالات المكررة' },
  admin: { hidden: true },
  access: { read: allow('payroll'), create: allow('payroll'), update: allow('payroll'), delete: allow('payroll') },
  fields: [
    {
      name: 'month',
      type: 'text',
      required: true,
      index: true,
      validate: (value: string | null | undefined) => (value && MONTH.test(value) ? true : 'الشهر لازم يبقى بالشكل 2026-12'),
    },
    { name: 'key', type: 'text', required: true, unique: true, maxLength: 400 },
    {
      name: 'choice',
      type: 'select',
      required: true,
      options: [
        { value: 'share', label: 'شير' },
        { value: 'member', label: 'لموديريتور واحدة' },
        { value: 'exclude', label: 'متتحسبش' },
      ],
    },
    { name: 'member', type: 'relationship', relationTo: 'users' },
  ],
}
