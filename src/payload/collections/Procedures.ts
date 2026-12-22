import type { CollectionConfig } from 'payload'

import { contentAccess } from '../access/content'
import { seoField } from '../fields/seo'
import { slugField } from '../fields/slug'
import { requirePublishPermission } from '../hooks/require-publish-permission'

export const Procedures: CollectionConfig = {
  slug: 'procedures',
  labels: { singular: 'عملية', plural: 'العمليات' },
  orderable: true,
  admin: { useAsTitle: 'title', group: 'المحتوى', defaultColumns: ['title', 'category', '_status', 'updatedAt'] },
  access: contentAccess,
  versions: { drafts: { autosave: { interval: 1500 } }, maxPerDoc: 50 },
  hooks: { beforeChange: [requirePublishPermission] },
  fields: [
    { name: 'title', label: 'اسم العملية', type: 'text', required: true, localized: true },
    { name: 'term', label: 'اسم التقنية باللاتيني', type: 'text', admin: { description: 'يظهر بجانب اسم العملية، مثل: Vaser' } },
    { name: 'category', label: 'التخصص', type: 'relationship', relationTo: 'procedure-categories', required: true },
    {
      name: 'notionPriceName',
      label: 'اسمها في جدول الأسعار في Notion',
      type: 'text',
      admin: { description: 'يربط العملية بسعر الكشف وبمعرفة نور، ويجب أن يطابق «Operation Name» في Notion تمامًا.' },
    },
    { name: 'summary', label: 'وصف قصير', type: 'textarea', localized: true },
    { name: 'image', label: 'الصورة الرئيسية', type: 'upload', relationTo: 'media' },
    {
      name: 'gallery',
      label: 'معرض الصور',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      maxRows: 12,
      // Before/after photos stay in their own section, where the patient's consent decides if they show.
      filterOptions: { purpose: { equals: 'site' }, mimeType: { contains: 'image/' } },
      admin: { description: 'تظهر بعد الصورة الرئيسية ويقلّب الزائر بينها. اسحب لتغيير الترتيب. صور قبل وبعد مكانها قسم «قبل وبعد».' },
    },
    { name: 'body', label: 'الشرح', type: 'richText', localized: true },
    {
      type: 'row',
      fields: [
        { name: 'duration', label: 'مدة العملية', type: 'text', localized: true },
        { name: 'recovery', label: 'فترة النقاهة', type: 'text', localized: true },
      ],
    },
    {
      name: 'faqs',
      label: 'أسئلة عن العملية',
      type: 'array',
      fields: [
        { name: 'question', label: 'السؤال', type: 'text', required: true, localized: true },
        { name: 'answer', label: 'الإجابة', type: 'textarea', required: true, localized: true },
      ],
    },
    slugField(),
    seoField,
  ],
}
