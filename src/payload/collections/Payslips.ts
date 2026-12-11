import type { CollectionConfig } from 'payload'

import { allow } from '../access/permissions'

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/
const MAX_MONEY = 10_000_000

// Only the extras the owner types in each month; cases and commission are always recomputed from Notion.
export const Payslips: CollectionConfig = {
  slug: 'payslips',
  labels: { singular: 'إضافات شهرية', plural: 'إضافات المرتبات' },
  admin: { hidden: true },
  access: { read: allow('payroll'), create: allow('payroll'), update: allow('payroll'), delete: allow('payroll') },
  indexes: [{ fields: ['month', 'member'], unique: true }],
  fields: [
    {
      name: 'month',
      type: 'text',
      required: true,
      index: true,
      validate: (value: string | null | undefined) => (value && MONTH.test(value) ? true : 'الشهر لازم يبقى بالشكل 2026-12'),
    },
    { name: 'member', type: 'relationship', relationTo: 'users', required: true },
    { name: 'bonus', type: 'number', min: 0, max: MAX_MONEY, defaultValue: 0 },
    { name: 'gift', type: 'number', min: 0, max: MAX_MONEY, defaultValue: 0 },
    { name: 'eid', type: 'number', min: 0, max: MAX_MONEY, defaultValue: 0 },
    { name: 'announcedAt', type: 'date' },
  ],
}
