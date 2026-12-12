import type { GlobalConfig } from 'payload'

import { allow } from '../access/permissions'

const MAX_MONEY = 10_000_000

export const Payroll: GlobalConfig = {
  slug: 'payroll',
  label: 'المرتبات والكوميشن',
  admin: { hidden: true },
  access: { read: allow('payroll'), update: allow('payroll') },
  fields: [
    {
      name: 'tiers',
      label: 'شرايح الكوميشن',
      type: 'array',
      maxRows: 12,
      fields: [
        { name: 'from', label: 'من الحالة رقم', type: 'number', required: true, min: 1, max: 1000 },
        { name: 'price', label: 'سعر الحالة (ج.م)', type: 'number', required: true, min: 0, max: MAX_MONEY },
      ],
    },
    { name: 'sharedCases', label: 'حالات الشير', type: 'checkbox', defaultValue: true },
    {
      name: 'callCenterSplit',
      label: 'حساب حالات الشير',
      type: 'select',
      defaultValue: 'own',
      options: [
        { value: 'higher', label: 'على شريحة الأعلى' },
        { value: 'lower', label: 'على شريحة الأقل' },
        { value: 'own', label: 'كل واحد حسب شريحته' },
        { value: 'each', label: 'حالة كاملة لكل واحد' },
      ],
    },
    { name: 'referralCaseType', label: 'نوع حالة الريفيرال في نوشن', type: 'text', maxLength: 100 },
    { name: 'referralPrice', label: 'سعر حالة الريفيرال (ج.م)', type: 'number', min: 0, max: MAX_MONEY },
    {
      name: 'statement',
      label: 'اللي بيظهر للفريق في كشفهم',
      type: 'group',
      fields: [
        { name: 'callCenter', type: 'checkbox', defaultValue: true },
        { name: 'referral', type: 'checkbox', defaultValue: true },
        { name: 'bonus', type: 'checkbox', defaultValue: true },
        { name: 'gift', type: 'checkbox', defaultValue: true },
        { name: 'eid', type: 'checkbox', defaultValue: true },
      ],
    },
    { name: 'cheers', label: 'لوحة الشرف والاحتفالات', type: 'checkbox', defaultValue: true },
    {
      name: 'members',
      label: 'فريق الكوميشن',
      type: 'array',
      maxRows: 30,
      fields: [
        { name: 'user', type: 'relationship', relationTo: 'users', required: true },
        { name: 'notionName', label: 'اسمه في خانة Registered By', type: 'text', maxLength: 100 },
        { name: 'baseSalary', label: 'المرتب الأساسي (ج.م)', type: 'number', min: 0, max: MAX_MONEY },
        {
          name: 'whatsapp',
          label: 'رقم واتساب لرسالة آخر الشهر',
          type: 'text',
          maxLength: 20,
          validate: (value: string | null | undefined) => !value || /^\+?\d{8,15}$/.test(value) || 'اكتب الرقم أرقام بس، زي 201001234567',
        },
      ],
    },
  ],
}
