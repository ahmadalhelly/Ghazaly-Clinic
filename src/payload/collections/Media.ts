import type { CollectionConfig } from 'payload'

import { allow, can } from '../access/permissions'
import { dropCleanCopy, keepCleanCopy, stampUpload } from '../hooks/watermark-upload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'ملف', plural: 'الصور والفيديو' },
  admin: { group: 'المحتوى', defaultColumns: ['filename', 'alt', 'purpose', 'updatedAt'] },
  access: {
    // Signed consent forms are patient records: only people with patient-data access can open them.
    read: ({ req }) => (can(req.user, 'patientData') ? true : { purpose: { not_equals: 'consent' } }),
    create: allow('content'), update: allow('content'), delete: allow('publish') },
  hooks: { beforeOperation: [stampUpload], afterChange: [keepCleanCopy], afterDelete: [dropCleanCopy] },
  upload: {
    // No SVG: it can carry script and would be served from the dashboard's origin.
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic', 'video/mp4', 'video/webm', 'application/pdf'],
    focalPoint: true,
    // Payload re-encodes images through sharp without metadata, so GPS and camera EXIF never reach the site.
    imageSizes: [
      { name: 'thumb', width: 320 },
      { name: 'card', width: 720 },
      { name: 'hero', width: 1600 },
    ],
    formatOptions: { format: 'webp', options: { quality: 82 } },
  },
  fields: [
    { name: 'alt', label: 'وصف الصورة بالعربي', type: 'text', required: true },
    {
      name: 'purpose',
      label: 'الاستخدام',
      type: 'select',
      defaultValue: 'site',
      options: [
        { value: 'site', label: 'صور الموقع' },
        { value: 'caseStudy', label: 'قبل وبعد' },
        { value: 'consent', label: 'ملف موافقة مريض' },
      ],
    },
    {
      name: 'noWatermark',
      label: 'من غير علامة مائية',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'للوجوهات والأيقونات والصور اللي مش محتاجة لوجو العيادة.' },
    },
    {
      name: 'meetsImageryRules',
      label: 'الصورة دي من العيادة ومفيهاش جسم مكشوف ولا شعر ستات مكشوف',
      type: 'checkbox',
      required: true,
      validate: (value: boolean | null | undefined) => value === true || 'لازم تأكد إن الصورة مطابقة لقواعد الصور قبل الرفع',
    },
  ],
}
