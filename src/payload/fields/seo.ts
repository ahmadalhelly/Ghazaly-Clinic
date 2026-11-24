import type { GroupField } from 'payload'

export const seoField: GroupField = {
  name: 'seo',
  label: 'جوجل والمشاركة',
  type: 'group',
  admin: { position: 'sidebar' },
  fields: [
    { name: 'title', label: 'عنوان جوجل', type: 'text', localized: true, maxLength: 70 },
    { name: 'description', label: 'وصف جوجل', type: 'textarea', localized: true, maxLength: 160 },
    { name: 'image', label: 'صورة المشاركة', type: 'upload', relationTo: 'media' },
    { name: 'noIndex', label: 'اخفيها من جوجل', type: 'checkbox', defaultValue: false },
  ],
}
