import type { CollectionConfig } from 'payload'

import { allow } from '../access/permissions'

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

// A month that keeps its own way of splitting the shared cases; a month with no row follows the general setting.
export const PayrollMonths: CollectionConfig = {
  slug: 'payroll-months',
  labels: { singular: 'إعداد شهر', plural: 'إعدادات الشهور' },
  admin: { hidden: true },
  access: { read: allow('payroll'), create: allow('payroll'), update: allow('payroll'), delete: allow('payroll') },
  fields: [
    {
      name: 'month',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      validate: (value: string | null | undefined) => (value && MONTH.test(value) ? true : 'الشهر لازم يبقى بالشكل 2026-12'),
    },
    {
      name: 'callCenterSplit',
      type: 'select',
      required: true,
      options: [
        { value: 'higher', label: 'على شريحة الأعلى' },
        { value: 'lower', label: 'على شريحة الأقل' },
        { value: 'own', label: 'كل واحد حسب شريحته' },
        { value: 'each', label: 'حالة كاملة لكل واحد' },
      ],
    },
  ],
}
