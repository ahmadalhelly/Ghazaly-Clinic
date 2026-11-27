import type { CollectionConfig } from 'payload'

import { allow } from '../access/permissions'

export const BookingDrafts: CollectionConfig = {
  slug: 'booking-drafts',
  labels: { singular: 'حجز متساب', plural: 'حجوزات متسابة' },
  admin: {
    useAsTitle: 'phone',
    group: 'الحجوزات',
    defaultColumns: ['patientName', 'phone', 'branch', 'status', 'createdAt'],
    description: 'زوار بدأوا الحجز وأدخلوا أرقامهم دون إكماله. تتواصل نور معهم تلقائيًا بعد المدة المحددة في إعدادات الحجز.',
  },
  // Rows are created only by /api/public/booking-drafts with overrideAccess, never from the admin.
  access: { read: allow('patientData'), create: () => false, update: allow('bookings'), delete: allow('patientData') },
  fields: [
    { name: 'draftKey', type: 'text', required: true, unique: true, admin: { hidden: true } },
    { name: 'phone', label: 'الموبايل', type: 'text', required: true },
    { name: 'patientName', label: 'الاسم', type: 'text' },
    {
      name: 'branch',
      label: 'الفرع',
      type: 'select',
      options: [
        { value: 'tanta', label: 'طنطا' },
        { value: 'tagamoa', label: 'التجمع' },
        { value: 'online', label: 'أونلاين' },
      ],
    },
    { name: 'procedure', label: 'العملية', type: 'text' },
    {
      name: 'status',
      label: 'الحالة',
      type: 'select',
      defaultValue: 'open',
      index: true,
      options: [
        { value: 'open', label: 'مستني' },
        { value: 'contacted', label: 'نور كلمته' },
        { value: 'booked', label: 'حجز' },
        { value: 'dismissed', label: 'مش مهتم' },
      ],
    },
    { name: 'contactedAt', label: 'اتكلم يوم', type: 'date', admin: { readOnly: true } },
    {
      name: 'utm',
      label: 'جه منين',
      type: 'group',
      admin: { readOnly: true },
      fields: [
        { name: 'source', type: 'text' },
        { name: 'campaign', type: 'text' },
      ],
    },
  ],
}
