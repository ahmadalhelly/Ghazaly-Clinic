import type { Field, GlobalConfig } from 'payload'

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

const text = (name: string, label: string, extra: Partial<Field> = {}): Field => ({ name, label, type: 'text', localized: true, ...extra }) as Field

const area = (name: string, label: string): Field => ({ name, label, type: 'textarea', localized: true })

const heading = (name: string, label: string, fields: Field[]): Field => ({
  name,
  label,
  type: 'group',
  fields: [{ type: 'row', fields: [text('eyebrow', 'السطر الصغير'), text('title', 'العنوان')] }, ...fields],
})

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
            { name: 'title', label: 'العنوان', type: 'text', required: true, localized: true, admin: { description: 'يظهر كلمةً كلمة' } },
            { name: 'text', label: 'النص', type: 'textarea', localized: true },
            {
              type: 'row',
              fields: [
                { name: 'primaryCta', label: 'نص زرار الحجز', type: 'text', localized: true, defaultValue: 'احجز كشف' },
                { name: 'secondaryCta', label: 'زرار نور', type: 'text', localized: true, defaultValue: 'ابدأ رحلتك مع نور' },
              ],
            },
            { name: 'background', label: 'صورة الدكتور (4:5)', type: 'upload', relationTo: 'media' },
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
              admin: { description: 'استخدم أرقامًا موثقة فقط، وأخفِ أي رقم غير مؤكد.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'value', label: 'الرقم', type: 'number', required: true, min: 0 },
                    { name: 'suffix', label: 'اللاحقة', type: 'text', admin: { description: 'مثل: +' } },
                    { name: 'label', label: 'العنوان', type: 'text', required: true, localized: true },
                    { name: 'visible', label: 'ظاهر', type: 'checkbox', defaultValue: true },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'عناوين الأقسام',
          name: 'headings',
          fields: [
            heading('specialties', 'التخصصات', [text('linkLabel', 'نص لينك كل العمليات')]),
            heading('reels', 'الريلز', [area('text', 'النص')]),
            heading('results', 'النتائج', []),
            heading('branches', 'الفروع', []),
          ],
        },
        {
          label: 'عن الدكتور',
          name: 'doctor',
          fields: [
            { name: 'photo', label: 'الصورة (4:5)', type: 'upload', relationTo: 'media' },
            { type: 'row', fields: [text('name', 'الاسم على الصورة'), text('role', 'اللقب على الصورة')] },
            { type: 'row', fields: [text('eyebrow', 'السطر الصغير'), text('title', 'العنوان')] },
            area('text', 'النبذة'),
            area('quote', 'كلمة الدكتور'),
            {
              name: 'story',
              label: 'السيرة الكاملة',
              type: 'textarea',
              localized: true,
              admin: { description: 'تظهر في صفحة الدكتور. سطر فاضي بين كل فقرة والتانية.' },
            },
            {
              name: 'career',
              label: 'المسيرة والمؤهلات',
              type: 'array',
              maxRows: 20,
              admin: { description: 'الأحدث فوق. اكتب المؤهلات الموثقة بس.' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'period', label: 'السنة', type: 'text' },
                    text('title', 'المؤهل أو المنصب', { required: true }),
                    text('place', 'المكان'),
                  ],
                },
              ],
            },
            {
              name: 'gallery',
              label: 'صور صفحة الدكتور',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              maxRows: 12,
              filterOptions: { purpose: { equals: 'site' }, mimeType: { contains: 'image/' } },
              admin: { description: 'تظهر بعد الصورة الرئيسية. اسحب لتغيير الترتيب.' },
            },
            {
              name: 'facts',
              label: 'معلومات سريعة',
              type: 'array',
              maxRows: 4,
              fields: [{ type: 'row', fields: [text('label', 'العنوان', { required: true }), text('value', 'القيمة', { required: true })] }],
            },
          ],
        },
        {
          label: 'باقة VIP',
          name: 'vip',
          fields: [
            { name: 'enabled', label: 'ظاهرة', type: 'checkbox', defaultValue: true },
            text('title', 'العنوان'),
            area('text', 'التفاصيل'),
            { type: 'row', fields: [text('ctaLabel', 'نص الزرار'), { name: 'whatsappMessage', label: 'رسالة واتساب الجاهزة', type: 'text' }] },
          ],
        },
        {
          label: 'ترتيب الأقسام',
          fields: [
            {
              name: 'sections',
              label: 'الأقسام',
              type: 'array',
              admin: { description: 'اسحب لتغيير الترتيب، وأوقف أي قسم لإخفائه.' },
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
            area('footerText', 'النص تحت السؤال'),
          ],
        },
      ],
    },
  ],
}
