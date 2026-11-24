import type { CollectionConfig } from 'payload'

import { contentAccess } from '../access/content'
import { requirePublishPermission } from '../hooks/require-publish-permission'

export const Faqs: CollectionConfig = {
  slug: 'faqs',
  labels: { singular: 'سؤال', plural: 'الأسئلة الشائعة' },
  orderable: true,
  admin: { useAsTitle: 'question', group: 'المحتوى' },
  access: contentAccess,
  versions: { drafts: true },
  hooks: { beforeChange: [requirePublishPermission] },
  fields: [
    { name: 'question', label: 'السؤال', type: 'text', required: true, localized: true },
    { name: 'answer', label: 'الإجابة', type: 'textarea', required: true, localized: true },
  ],
}
