import type { Block, Field } from 'payload'

import { ACTION_KINDS, isSafeHref } from '@/domain/custom-section'

const action: Field = {
  name: 'action',
  label: 'الزرار',
  type: 'group',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'kind', label: 'نوعه', type: 'select', defaultValue: 'none', options: [...ACTION_KINDS] },
        {
          name: 'label',
          label: 'نص الزرار',
          type: 'text',
          localized: true,
          admin: { condition: (_, sibling) => sibling?.kind && sibling.kind !== 'none' },
        },
        {
          name: 'href',
          label: 'اللينك',
          type: 'text',
          admin: { condition: (_, sibling) => sibling?.kind === 'link', description: 'صفحة داخل الموقع مثل /offers، أو رابط يبدأ بـ https://' },
          validate: (value: string | null | undefined, { siblingData }: { siblingData: { kind?: string } }) =>
            siblingData.kind !== 'link' || (typeof value === 'string' && isSafeHref(value)) || 'اكتب لينك صحيح',
        },
      ],
    },
  ],
}

const photo = (required: boolean): Field => ({
  name: 'photo',
  label: 'الصورة',
  type: 'upload',
  relationTo: 'media',
  required,
  filterOptions: { mimeType: { contains: 'image' } },
})

const TextBlock: Block = {
  slug: 'text',
  labels: { singular: 'نص', plural: 'نصوص' },
  fields: [{ name: 'text', label: 'النص', type: 'textarea', required: true, localized: true }, action],
}

const ImageTextBlock: Block = {
  slug: 'imageText',
  labels: { singular: 'صورة ونص', plural: 'صورة ونص' },
  fields: [
    photo(true),
    { name: 'text', label: 'النص', type: 'textarea', required: true, localized: true },
    {
      name: 'photoSide',
      label: 'مكان الصورة على الكمبيوتر',
      type: 'radio',
      defaultValue: 'start',
      options: [
        { value: 'start', label: 'يمين' },
        { value: 'end', label: 'شمال' },
      ],
    },
    action,
  ],
}

const WheelBlock: Block = {
  slug: 'wheel',
  labels: { singular: 'عجلة كروت', plural: 'عجلات كروت' },
  fields: [
    {
      name: 'dial',
      label: 'عجلة تحت الكروت على الموبايل',
      type: 'checkbox',
      defaultValue: true,
      admin: { description: 'عند إيقافها تُعرض البطاقات بالتمرير الأفقي دون عجلة' },
    },
    {
      name: 'cards',
      label: 'الكروت',
      type: 'array',
      minRows: 1,
      maxRows: 20,
      labels: { singular: 'كارت', plural: 'كروت' },
      fields: [
        { name: 'title', label: 'العنوان', type: 'text', required: true, localized: true },
        { name: 'text', label: 'النص', type: 'textarea', localized: true },
        photo(false),
        action,
      ],
    },
  ],
}

export const SECTION_BLOCKS: Block[] = [WheelBlock, TextBlock, ImageTextBlock]
