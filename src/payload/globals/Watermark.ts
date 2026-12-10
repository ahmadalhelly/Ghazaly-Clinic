import type { GlobalConfig } from 'payload'

import { WATERMARK_POSITION_LABEL, WATERMARK_POSITIONS, WATERMARK_TONE_LABEL, WATERMARK_TONES } from '@/domain/watermark'

import { allow } from '../access/permissions'

export const Watermark: GlobalConfig = {
  slug: 'watermark',
  label: 'العلامة المائية',
  admin: { group: 'الإعدادات', description: 'لوجو العيادة على صور الموقع وصور قبل وبعد وقت الرفع. ملفات الموافقة ما بتتلمسش.' },
  access: { read: allow('appearance'), update: allow('appearance') },
  fields: [
    { name: 'enabled', label: 'حط اللوجو على الصور الجديدة', type: 'checkbox', defaultValue: false },
    {
      name: 'tone',
      label: 'لون اللوجو',
      type: 'select',
      defaultValue: 'auto',
      options: WATERMARK_TONES.map((value) => ({ value, label: WATERMARK_TONE_LABEL[value] })),
    },
    {
      name: 'position',
      label: 'المكان',
      type: 'select',
      defaultValue: 'bottomLeft',
      options: WATERMARK_POSITIONS.map((value) => ({ value, label: WATERMARK_POSITION_LABEL[value] })),
    },
    { name: 'sizePercent', label: 'حجم اللوجو من الصورة (%)', type: 'number', defaultValue: 18, min: 5, max: 40 },
    { name: 'opacityPercent', label: 'الوضوح (%)', type: 'number', defaultValue: 60, min: 10, max: 100 },
    { name: 'marginPercent', label: 'البعد عن الحافة (%)', type: 'number', defaultValue: 3, min: 0, max: 10 },
    { name: 'minWidth', label: 'أقل عرض للصورة (بكسل)', type: 'number', defaultValue: 400, min: 0, max: 4000 },
  ],
}
