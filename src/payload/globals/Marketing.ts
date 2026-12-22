import type { GlobalConfig } from 'payload'

import { AD_EVENTS } from '@/domain/ad-event'

import { allow } from '../access/permissions'

const trackingId = (name: string, label: string, pattern: RegExp, example: string) => ({
  name,
  label,
  type: 'text' as const,
  validate: (value: string | null | undefined) => !value || pattern.test(value) || `الشكل المتوقع: ${example}`,
})

export const Marketing: GlobalConfig = {
  slug: 'marketing',
  label: 'التسويق والحملات',
  admin: { group: 'الإعدادات' },
  access: { read: () => true, update: allow('marketing') },
  versions: { max: 30 },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'أكواد التتبع',
          fields: [
            trackingId('metaPixelId', 'Meta Pixel ID', /^\d{10,20}$/, '1234567890123456'),
            trackingId('gtmId', 'Google Tag Manager', /^GTM-[A-Z0-9]+$/, 'GTM-ABC1234'),
            trackingId('ga4Id', 'Google Analytics 4', /^G-[A-Z0-9]+$/, 'G-ABC123DEF4'),
            trackingId('tiktokPixelId', 'TikTok Pixel', /^[A-Z0-9]{15,25}$/, 'C1ABCDEF2GHIJKL3MNOP'),
            trackingId('snapPixelId', 'Snapchat Pixel', /^[a-f0-9-]{36}$/, 'uuid'),
            {
              name: 'events',
              label: 'الأحداث اللي بتتبعت',
              type: 'select',
              hasMany: true,
              defaultValue: [...AD_EVENTS],
              options: [
                { value: 'ViewContent', label: 'زيارة صفحة عملية' },
                { value: 'InitiateCheckout', label: 'فتح شيت الحجز' },
                { value: 'Schedule', label: 'حجز تم' },
                { value: 'Contact', label: 'ضغط واتساب' },
                { value: 'Lead', label: 'ضغط حجز أو واتساب من محادثة نور' },
              ],
            },
          ],
        },
        {
          label: 'العروض',
          fields: [
            {
              name: 'offers',
              label: 'العروض',
              type: 'array',
              fields: [
                { name: 'title', label: 'العنوان', type: 'text', required: true, localized: true },
                { name: 'text', label: 'التفاصيل', type: 'textarea', localized: true },
                { name: 'procedure', label: 'العملية', type: 'relationship', relationTo: 'procedures' },
                {
                  type: 'row',
                  fields: [
                    { name: 'startsAt', label: 'من', type: 'date', required: true },
                    { name: 'endsAt', label: 'لحد', type: 'date', required: true },
                    { name: 'enabled', label: 'شغال', type: 'checkbox', defaultValue: true },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'النوافذ',
          fields: [
            {
              name: 'popups',
              label: 'النوافذ المنبثقة',
              type: 'array',
              fields: [
                { name: 'title', label: 'العنوان', type: 'text', required: true, localized: true },
                { name: 'text', label: 'النص', type: 'textarea', localized: true },
                {
                  name: 'trigger',
                  label: 'تظهر',
                  type: 'select',
                  defaultValue: 'delay',
                  options: [
                    { value: 'delay', label: 'بعد ثواني' },
                    { value: 'exit', label: 'لما الزائر يخرج' },
                    { value: 'scroll', label: 'بعد نص الصفحة' },
                  ],
                },
                {
                  name: 'delaySeconds',
                  label: 'بعد كام ثانية',
                  type: 'number',
                  defaultValue: 40,
                  admin: { condition: (_, sibling) => sibling.trigger === 'delay' },
                },
                { name: 'pages', label: 'في صفحات (فاضي = كله)', type: 'text', hasMany: true },
                { name: 'enabled', label: 'شغالة', type: 'checkbox', defaultValue: false },
              ],
            },
          ],
        },
      ],
    },
  ],
}
