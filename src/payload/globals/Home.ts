import type { GlobalConfig } from 'payload'

import { allow } from '../access/permissions'
import { requirePublishPermission } from '../hooks/require-publish-permission'

export const HOME_SECTIONS = [
  { value: 'hero', label: 'الواجهة' },
  { value: 'counters', label: 'العدادات' },
  { value: 'specialties', label: 'عجلة التخصصات' },
  { value: 'reels', label: 'الريلز' },
  { value: 'results', label: 'النتائج' },
  { value: 'branches', label: 'الفروع' },
  { value: 'doctor', label: 'عن الدكتور' },
  { value: 'faq', label: 'الأسئلة' },
] as const

export const Home: GlobalConfig = {
  slug: 'home',
  label: 'الصفحة الرئيسية',
  admin: { group: 'المحتوى' },
  access: { read: () => true, update: allow('content') },
  versions: { drafts: { autosave: { interval: 1500 } }, max: 50 },
  hooks: { beforeChange: [requirePublishPermission] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'الواجهة',
          name: 'hero',
          fields: [
            { name: 'eyebrow', label: 'السطر الصغير فوق العنوان', type: 'text', localized: true },
            { name: 'title', label: 'العنوان', type: 'text', required: true, localized: true, admin: { description: 'بيظهر كلمة كلمة' } },
            { name: 'text', label: 'النص', type: 'textarea', localized: true },
            {
              type: 'row',
              fields: [
                { name: 'primaryCta', label: 'نص زرار الحجز', type: 'text', localized: true, defaultValue: 'احجز كشف' },
                { name: 'secondaryCta', label: 'الزرار التاني', type: 'text', localized: true, defaultValue: 'شوف النتائج' },
              ],
            },
            { name: 'background', label: 'الخلفية', type: 'upload', relationTo: 'media' },
          ],
        },
        {
          label: 'العدادات',
          fields: [
            {
              name: 'counters',
              label: 'العدادات',
              type: 'array',
              maxRows: 6,
              admin: { description: 'أرقام حقيقية بس. اخفي أي رقم مش متأكد منه.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'value', label: 'الرقم', type: 'number', required: true, min: 0 },
                    { name: 'suffix', label: 'اللاحقة', type: 'text', admin: { description: 'مثال: +' } },
                    { name: 'label', label: 'العنوان', type: 'text', required: true, localized: true },
                    { name: 'visible', label: 'ظاهر', type: 'checkbox', defaultValue: true },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'ترتيب الأقسام',
          fields: [
            {
              name: 'sections',
              label: 'الأقسام',
              type: 'array',
              admin: { description: 'اسحب للترتيب، واقفل أي قسم مش عايزه يظهر.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'section', label: 'القسم', type: 'select', required: true, options: [...HOME_SECTIONS] },
                    { name: 'visible', label: 'ظاهر', type: 'checkbox', defaultValue: true },
                  ],
                },
              ],
              defaultValue: HOME_SECTIONS.map(({ value }) => ({ section: value, visible: true })),
            },
            {
              name: 'dial',
              label: 'عجلة التخصصات',
              type: 'group',
              fields: [
                { name: 'sound', label: 'صوت التكة', type: 'checkbox', defaultValue: true },
                { name: 'haptics', label: 'الاهتزاز على الموبايل', type: 'checkbox', defaultValue: true },
              ],
            },
          ],
        },
        {
          label: 'النتائج والفوتر',
          fields: [
            { name: 'resultsGateText', label: 'نص بوابة النتائج', type: 'textarea', localized: true },
            { name: 'footerQuestion', label: 'سؤال الفوتر', type: 'text', localized: true, defaultValue: 'عندك سؤال قبل ما تحجز؟' },
          ],
        },
      ],
    },
  ],
}
