import type { CollectionConfig } from 'payload'

import { SECTION_ANCHORS } from '@/domain/custom-section'

import { contentAccess } from '../access/content'
import { SECTION_BLOCKS } from '../blocks/section-blocks'
import { requirePublishPermission } from '../hooks/require-publish-permission'

export const SiteSections: CollectionConfig = {
  slug: 'site-sections',
  labels: { singular: 'قسم', plural: 'الأقسام' },
  orderable: true,
  admin: {
    useAsTitle: 'name',
    group: 'المحتوى',
    defaultColumns: ['name', 'anchor', '_status'],
    description: 'قسم تعمله مرة وتحطه في الرئيسية أو في أي صفحة.',
  },
  access: contentAccess,
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: { beforeChange: [requirePublishPermission] },
  fields: [
    { name: 'name', label: 'اسم داخلي', type: 'text', required: true, admin: { description: 'للفريق بس' } },
    {
      type: 'row',
      fields: [
        { name: 'eyebrow', label: 'السطر الصغير', type: 'text', localized: true },
        { name: 'title', label: 'العنوان', type: 'text', localized: true },
      ],
    },
    {
      name: 'anchor',
      label: 'مكانه في الرئيسية',
      type: 'select',
      options: [...SECTION_ANCHORS],
      admin: { description: 'سيبه فاضي لو القسم للصفحات بس', isClearable: true },
    },
    { name: 'blocks', label: 'المحتوى', type: 'blocks', required: true, minRows: 1, maxRows: 8, blocks: SECTION_BLOCKS },
  ],
}
