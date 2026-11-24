import type { GlobalConfig } from 'payload'

import { allow } from '../access/permissions'

export const BookingSettings: GlobalConfig = {
  slug: 'booking-settings',
  label: 'إعدادات الحجز',
  admin: { group: 'الحجوزات' },
  access: { read: allow('bookings'), update: allow('schedule') },
  versions: { max: 30 },
  fields: [
    {
      name: 'bookingsDataSourceId',
      label: 'جدول حجوزات الشهر في Notion',
      type: 'text',
      required: true,
      admin: {
        description: 'كل شهر بيتعمل «Month’s List» جديد. الصق هنا الـ ID بتاع جدول الشهر الحالي (من رابط الجدول).',
      },
      validate: (value: string | null | undefined) =>
        (typeof value === 'string' && /^[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}$/i.test(value)) || 'ده مش ID صحيح',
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
