import type { CollectionConfig } from 'payload'

import { contentAccess } from '../access/content'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { datePublication } from '../hooks/date-publication'
import { requirePublishPermission } from '../hooks/require-publish-permission'

export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'مقال', plural: 'المقالات' },
  admin: { useAsTitle: 'title', group: 'المحتوى', defaultColumns: ['title', 'procedure', '_status', 'publishedAt'] },
  access: contentAccess,
  versions: { drafts: { autosave: { interval: 1500 }, schedulePublish: true }, maxPerDoc: 50 },
  hooks: { beforeChange: [requirePublishPermission, datePublication] },
  fields: [
    { name: 'title', label: 'العنوان', type: 'text', required: true, localized: true },
    { name: 'excerpt', label: 'ملخص', type: 'textarea', localized: true },
    { name: 'cover', label: 'الغلاف', type: 'upload', relationTo: 'media' },
    { name: 'body', label: 'المقال', type: 'richText', required: true, localized: true },
    { name: 'procedure', label: 'عملية مرتبطة', type: 'relationship', relationTo: 'procedures' },
    {
      name: 'publishedAt',
      label: 'تاريخ النشر',
      type: 'date',
      admin: { position: 'sidebar', description: 'لو سبته فاضي بيتسجل يوم النشر. تاريخ جاي بيأخر ظهور المقال لحد يومه.' },
    },
    slugField(),
    seoField,
  ],
}
