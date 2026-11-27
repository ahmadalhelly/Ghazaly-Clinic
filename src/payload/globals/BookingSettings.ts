import type { GlobalConfig } from 'payload'

import { allow } from '../access/permissions'

const NOTION_ID = /[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}/i

// Accepts a bare id or a copied Notion link; links end in the database id followed by an optional view id.
function notionIdIn(text: string): string | null {
  const path = text.trim().split(/[?#]/)[0] ?? ''
  const match = path.match(new RegExp(`${NOTION_ID.source}$`, 'i')) ?? path.match(NOTION_ID)
  return match ? match[0].replaceAll('-', '').toLowerCase() : null
}

export const BookingSettings: GlobalConfig = {
  slug: 'booking-settings',
  label: 'إعدادات الحجز',
  admin: { group: 'الحجوزات' },
  access: { read: allow('bookings'), update: allow('schedule') },
  versions: { max: 30 },
  fields: [
    {
      name: 'bookingsDataSourceId',
      label: 'جدول حجوزات احتياطي في Notion',
      type: 'text',
      admin: {
        description: 'يُستورد جدول الشهر تلقائيًا من «Monthly Booking List»، ويُستخدم هذا الرابط فقط إذا لم يجد الاستيراد التلقائي الجدول.',
      },
      hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? (notionIdIn(value) ?? value.trim()) : value)] },
      validate: (value: string | null | undefined) => !value || notionIdIn(value) === value || 'الصق رابط الجدول من نوشن أو الـ ID بتاعه',
    },
    {
      type: 'row',
      fields: [
        { name: 'horizonDays', label: 'الحجز متاح لحد كام يوم قدام', type: 'number', min: 1, max: 90, defaultValue: 21 },
        { name: 'sameDayCutoffHours', label: 'آخر حجز لنفس اليوم قبلها بكام ساعة', type: 'number', min: 0, max: 24, defaultValue: 2 },
      ],
    },
    {
      name: 'recovery',
      label: 'استرجاع الحجز اللي ماكملش',
      type: 'group',
      fields: [
        { name: 'enabled', label: 'شغال', type: 'checkbox', defaultValue: true },
        { name: 'delayMinutes', label: 'نور تكلمه بعد كام دقيقة', type: 'number', min: 15, max: 1440, defaultValue: 60 },
      ],
    },
    {
      name: 'consent',
      label: 'موافقات صور قبل وبعد',
      type: 'group',
      fields: [
        { name: 'validMonths', label: 'الموافقة سارية كام شهر', type: 'number', min: 1, max: 60, defaultValue: 24 },
        { name: 'warnDaysBefore', label: 'نبهني قبل انتهائها بكام يوم', type: 'number', min: 1, max: 60, defaultValue: 14 },
      ],
    },
  ],
}
