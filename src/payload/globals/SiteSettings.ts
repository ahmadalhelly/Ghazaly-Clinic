import type { Field, GlobalConfig } from 'payload'

import { allow } from '../access/permissions'
import { notifyTeam } from '../alerts/notify-team'

const httpsUrl = (value: string | null | undefined) => !value || /^https:\/\/\S+$/.test(value) || 'حط رابط يبدأ بـ https://'

function branch(name: string, label: string, withMap: boolean): Field {
  return {
    name,
    label,
    type: 'group',
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'name', label: 'الاسم', type: 'text', required: true, localized: true },
          { name: 'term', label: 'الاسم باللاتيني فوق الصورة', type: 'text' },
        ],
      },
      { name: 'place', label: 'سطر قصير تحت الاسم', type: 'text', localized: true, admin: { description: 'يظهر في تذييل الموقع ونافذة الحجز' } },
      { name: 'address', label: 'العنوان كامل', type: 'textarea', localized: true },
      ...(withMap ? [{ name: 'mapUrl', label: 'رابط جوجل ماب', type: 'text' as const, validate: httpsUrl }] : []),
      { name: 'photo', label: 'الصورة (4:5)', type: 'upload', relationTo: 'media' },
    ],
  }
}

const handle = (name: string, label: string) => ({ name, label, type: 'text' as const, defaultValue: '@ghazaly.clinic' })

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'الإعدادات العامة',
  admin: { group: 'الإعدادات' },
  access: { read: () => true, update: allow('settings') },
  versions: { max: 30 },
  hooks: {
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        const enabled = Boolean(doc.maintenance?.enabled)
        if (enabled !== Boolean(previousDoc?.maintenance?.enabled)) {
          await notifyTeam(req.payload, 'maintenanceChanged', {
            title: enabled ? 'وضع الصيانة اتشغّل' : 'وضع الصيانة اتقفل',
            link: '/admin/settings',
          })
        }
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'بيانات العيادة',
          fields: [
            { name: 'clinicName', label: 'الاسم', type: 'text', required: true, localized: true, defaultValue: 'عيادات د. محمد الغزالي' },
            { name: 'doctorTitle', label: 'اللقب الرسمي', type: 'text', localized: true, defaultValue: 'مدرس واستشاري جراحات التجميل بكلية الطب' },
            { name: 'slogan', label: 'الشعار', type: 'text', defaultValue: 'Be Natural, Be True' },
            { name: 'whatsapp', label: 'واتساب', type: 'text', required: true, defaultValue: '+201044378856' },
            { name: 'phone', label: 'رقم الاتصال', type: 'text', defaultValue: '+201030575262' },
            { name: 'responseHours', label: 'ساعات الرد', type: 'text', localized: true },
          ],
        },
        {
          label: 'الفروع',
          description: 'تُقرأ المواعيد وسعر الكشف من Notion، وهنا بيانات العرض فقط.',
          fields: [branch('tanta', 'طنطا', true), branch('tagamoa', 'التجمع الخامس', true), branch('online', 'أونلاين', false)],
        },
        {
          label: 'السوشيال',
          fields: [
            handle('instagram', 'Instagram'),
            handle('tiktok', 'TikTok'),
            handle('youtube', 'YouTube'),
            { name: 'facebook', label: 'Facebook', type: 'text', defaultValue: 'https://www.facebook.com/Ghazaly.Clinics' },
          ],
        },
        {
          label: 'شريط الإعلان',
          fields: [
            {
              name: 'announcement',
              type: 'group',
              label: false,
              fields: [
                { name: 'enabled', label: 'اظهر الشريط', type: 'checkbox', defaultValue: false },
                { name: 'text', label: 'النص', type: 'text', localized: true },
                { name: 'link', label: 'الرابط', type: 'text' },
                {
                  type: 'row',
                  fields: [
                    { name: 'startsAt', label: 'من', type: 'date' },
                    { name: 'endsAt', label: 'لحد', type: 'date' },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'الصيانة والصفحات القانونية',
          fields: [
            {
              name: 'maintenance',
              type: 'group',
              label: 'وضع الصيانة',
              fields: [
                {
                  name: 'enabled',
                  label: 'شغّل وضع الصيانة',
                  type: 'checkbox',
                  defaultValue: false,
                  admin: {
                    description:
                      'يرى الزوار صفحة الصيانة، بينما تعمل لوحة التحكم وروابط موافقة المرضى بشكل طبيعي، ويرى أعضاء الفريق المسجلون الموقع كما هو.',
                  },
                },
                {
                  name: 'message',
                  label: 'الرسالة',
                  type: 'textarea',
                  localized: true,
                  defaultValue: 'بنجهّز حاجات جديدة على الموقع وراجعين قريب. للحجز أو أي سؤال كلمنا على واتساب.',
                },
                {
                  name: 'until',
                  label: 'راجعين إمتى (اختياري)',
                  type: 'date',
                  admin: {
                    date: { pickerAppearance: 'dayAndTime', timeFormat: 'h:mm a' },
                    description: 'يظهر للزوار، ويتوقف وضع الصيانة تلقائيًا بعد هذا الموعد.',
                  },
                },
                { name: 'showWhatsapp', label: 'اظهر زرار واتساب للحجز', type: 'checkbox', defaultValue: true },
              ],
            },
            { name: 'privacyPolicy', label: 'سياسة الخصوصية', type: 'richText', localized: true },
            { name: 'terms', label: 'الشروط والأحكام', type: 'richText', localized: true },
            { name: 'imageConsentPolicy', label: 'سياسة الموافقة على نشر الصور', type: 'richText', localized: true },
          ],
        },
      ],
    },
  ],
}
