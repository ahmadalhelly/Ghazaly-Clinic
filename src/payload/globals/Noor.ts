import type { GlobalConfig } from 'payload'

import { allow } from '../access/permissions'

export const Noor: GlobalConfig = {
  slug: 'noor',
  label: 'نور',
  admin: { group: 'الإعدادات', description: 'نور على الموقع. تعتمد على المعرفة نفسها من Notion (الأسعار والمواعيد) مثل نور على واتساب.' },
  access: { read: () => true, update: allow('noor') },
  versions: { max: 30 },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'enabledOnSite', label: 'نور على الموقع', type: 'checkbox', defaultValue: true },
        { name: 'canBook', label: 'نور تحجز مباشرة', type: 'checkbox', defaultValue: true },
        { name: 'canQuotePrices', label: 'نور تقول أسعار تقريبية', type: 'checkbox', defaultValue: false },
      ],
    },
    { name: 'greeting', label: 'رسالة الترحيب', type: 'textarea', localized: true },
    { name: 'consentText', label: 'نص شاشة الموافقة', type: 'textarea', localized: true },
    {
      name: 'suggestedQuestions',
      label: 'الأسئلة المقترحة للزائر',
      type: 'array',
      maxRows: 6,
      fields: [{ name: 'question', label: 'السؤال', type: 'text', required: true, localized: true }],
    },
    {
      name: 'handoff',
      label: 'نور تسيب المحادثة للفريق لما',
      type: 'group',
      fields: [
        { name: 'onFinalPrice', label: 'المريض يطلب سعر نهائي', type: 'checkbox', defaultValue: true },
        { name: 'onComplaint', label: 'شكوى أو زعل', type: 'checkbox', defaultValue: true },
        { name: 'onPostOpQuestion', label: 'سؤال طبي بعد العملية (بيتبعت للدكتور)', type: 'checkbox', defaultValue: true },
      ],
    },
  ],
}
