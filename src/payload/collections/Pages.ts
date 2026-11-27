import type { CollectionConfig } from 'payload'

import { PAGE_SLUG, RESERVED_SLUGS } from '@/domain/custom-section'

import { contentAccess } from '../access/content'
import { requirePublishPermission } from '../hooks/require-publish-permission'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'صفحة', plural: 'الصفحات' },
  orderable: true,
  admin: { useAsTitle: 'title', group: 'المحتوى', defaultColumns: ['title', 'slug', 'inFooter', '_status'] },
  access: contentAccess,
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: { beforeChange: [requirePublishPermission] },
  fields: [
    { name: 'title', label: 'العنوان', type: 'text', required: true, localized: true },
    {
      name: 'slug',
      label: 'الرابط',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { description: 'حروف إنجليزية صغيرة وأرقام وشرطات، مثل offers ليصبح الرابط ghazalyclinics.com/offers' },
      validate: (value: string | null | undefined) => {
        if (!value || value.length > 60 || !PAGE_SLUG.test(value)) return 'حروف إنجليزي صغيرة وأرقام وشرطة بس'
        return !RESERVED_SLUGS.has(value) || 'الرابط ده محجوز للموقع، اختار غيره'
      },
    },
    { name: 'description', label: 'وصف لجوجل', type: 'textarea', localized: true, maxLength: 170 },
    {
      name: 'sections',
      label: 'الأقسام',
      type: 'relationship',
      relationTo: 'site-sections',
      hasMany: true,
      required: true,
      admin: { description: 'اسحب لتغيير الترتيب' },
    },
    { name: 'inFooter', label: 'لينك في الفوتر', type: 'checkbox', defaultValue: false },
  ],
}
