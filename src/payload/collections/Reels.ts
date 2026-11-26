import type { CollectionConfig } from 'payload'

import { REEL_PLACEMENT_LABEL, REEL_PLACEMENTS } from '@/domain/reel'

import { contentAccess } from '../access/content'
import { requirePublishPermission } from '../hooks/require-publish-permission'

export const Reels: CollectionConfig = {
  slug: 'reels',
  labels: { singular: 'ريل', plural: 'الريلز' },
  orderable: true,
  admin: { useAsTitle: 'title', group: 'المحتوى', defaultColumns: ['title', 'source', 'procedure', '_status'] },
  access: contentAccess,
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: { beforeChange: [requirePublishPermission] },
  fields: [
    { name: 'title', label: 'العنوان', type: 'text', required: true, localized: true },
    {
      name: 'shortTitle',
      label: 'اسم قصير',
      type: 'text',
      localized: true,
      maxLength: 24,
      admin: { description: 'بيظهر في عجلة الاختيار على الموبايل، مثال: الفيزر' },
    },
    {
      name: 'source',
      label: 'المصدر',
      type: 'select',
      required: true,
      defaultValue: 'upload',
      options: [
        { value: 'upload', label: 'رفع مباشر' },
        { value: 'facebook', label: 'Facebook' },
        { value: 'instagram', label: 'Instagram' },
        { value: 'tiktok', label: 'TikTok' },
        { value: 'youtube', label: 'YouTube' },
      ],
    },
    {
      name: 'video',
      label: 'الفيديو (9:16)',
      type: 'upload',
      relationTo: 'media',
      admin: { condition: (_, sibling) => sibling.source === 'upload' },
    },
    {
      name: 'externalUrl',
      label: 'رابط الريل',
      type: 'text',
      admin: { condition: (_, sibling) => sibling.source !== 'upload' },
      validate: (value: string | null | undefined, { siblingData }: { siblingData: { source?: string } }) =>
        siblingData.source === 'upload' || (typeof value === 'string' && /^https:\/\//.test(value)) || 'حط رابط يبدأ بـ https://',
    },
    {
      name: 'platformId',
      label: 'رقم الفيديو على المنصة',
      type: 'text',
      admin: {
        readOnly: true,
        condition: (_, sibling) => sibling.source === 'facebook' || sibling.source === 'instagram',
        description: 'بيتملى لوحده لما الريل يتسحب من الصفحة، والفيديو بيشتغل على الموقع من فيسبوك مباشرة',
      },
      validate: (value: string | null | undefined) => !value || /^\d{1,30}$/.test(value) || 'رقم مش صحيح',
    },
    { name: 'cover', label: 'الغلاف', type: 'upload', relationTo: 'media' },
    {
      name: 'placements',
      label: 'يظهر فين',
      type: 'select',
      hasMany: true,
      defaultValue: ['videos'],
      options: REEL_PLACEMENTS.map((value) => ({ value, label: REEL_PLACEMENT_LABEL[value] })),
      admin: { description: '«قسم العمليات» بيعرض الريل جوه تفاصيل التخصص بتاعه، فمحتاج يكون مربوط بعملية' },
    },
    {
      name: 'procedure',
      label: 'العملية المرتبطة',
      type: 'relationship',
      relationTo: 'procedures',
      admin: { description: 'زرار «احجز» تحت الريل بيختار العملية دي تلقائياً' },
    },
  ],
}
