import type { CollectionConfig } from 'payload'

import { contentAccess } from '../access/content'
import { requirePublishPermission } from '../hooks/require-publish-permission'

export const ProcedureCategories: CollectionConfig = {
  slug: 'procedure-categories',
  labels: { singular: 'تخصص', plural: 'التخصصات' },
  orderable: true,
  admin: {
    useAsTitle: 'name',
    group: 'المحتوى',
    defaultColumns: ['name', 'term', '_status'],
    description: 'هذا الترتيب هو ترتيب عجلة التخصصات على الموقع. اسحب لتغييره.',
  },
  access: contentAccess,
  versions: { drafts: true, maxPerDoc: 30 },
  hooks: { beforeChange: [requirePublishPermission] },
  fields: [
    { name: 'name', label: 'الاسم', type: 'text', required: true, localized: true },
    { name: 'term', label: 'الكلمة اللاتيني تحت الاسم', type: 'text', admin: { description: 'مثل: Vaser، Deep Plane' } },
    { name: 'image', label: 'الصورة', type: 'upload', relationTo: 'media' },
    { name: 'summary', label: 'سطر تعريفي', type: 'textarea', localized: true },
  ],
}
