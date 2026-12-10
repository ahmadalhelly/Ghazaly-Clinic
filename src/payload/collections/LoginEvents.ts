import type { CollectionConfig } from 'payload'

import { allow } from '../access/permissions'

export const LOGIN_OUTCOMES = [
  { value: 'succeeded', label: 'دخل' },
  { value: 'wrongPassword', label: 'كلمة سر غلط' },
  { value: 'unknownEmail', label: 'إيميل مش مسجل' },
  { value: 'locked', label: 'الحساب مقفول' },
  { value: 'wrongCode', label: 'كود تحقق غلط' },
  { value: 'secondStepPassed', label: 'عدّى التحقق بخطوتين' },
  { value: 'twoFactorEnabled', label: 'فعّل التحقق بخطوتين' },
  { value: 'googleUnknown', label: 'حساب جوجل مش مسجل' },
] as const

export const LoginEvents: CollectionConfig = {
  slug: 'login-events',
  labels: { singular: 'محاولة دخول', plural: 'سجل الدخول' },
  admin: { group: 'الفريق', hidden: true },
  // Written only by the sign-in routes, never by hand.
  access: { read: allow('team'), create: () => false, update: () => false, delete: () => false },
  defaultSort: '-createdAt',
  fields: [
    { name: 'outcome', type: 'select', required: true, index: true, options: [...LOGIN_OUTCOMES] },
    { name: 'email', type: 'text', index: true },
    { name: 'user', type: 'relationship', relationTo: 'users' },
    {
      name: 'method',
      type: 'select',
      required: true,
      options: [
        { value: 'password', label: 'كلمة سر' },
        { value: 'google', label: 'جوجل' },
        { value: 'twoFactor', label: 'التحقق بخطوتين' },
      ],
    },
    { name: 'ip', type: 'text' },
    {
      name: 'device',
      type: 'select',
      options: [
        { value: 'desktop', label: 'كمبيوتر' },
        { value: 'mobile', label: 'موبايل' },
        { value: 'tablet', label: 'تابلت' },
        { value: 'bot', label: 'برنامج آلي' },
      ],
    },
    { name: 'browser', type: 'text' },
    { name: 'os', type: 'text' },
    { name: 'userAgent', type: 'text' },
  ],
}
