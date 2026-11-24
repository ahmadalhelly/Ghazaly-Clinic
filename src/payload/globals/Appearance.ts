import type { GlobalConfig, TextField } from 'payload'

import { contrastRatio, isHexColor } from '@/lib/contrast'

import { allow } from '../access/permissions'

const MIN_CONTRAST = 4.5

function color(name: string, label: string, defaultValue: string): TextField {
  return {
    name,
    label,
    type: 'text',
    defaultValue,
    admin: { components: { Field: '@/payload/admin/components/ColorField#ColorField' } },
    validate: (value: string | null | undefined) => isHexColor(value) || 'اكتب اللون بالشكل ده: #D4B88C',
  }
}

type Palette = { background?: unknown; text?: unknown; accent?: unknown }

function validatePalette(value: unknown): true | string {
  if (typeof value !== 'object' || value === null) return true
  const palette: Palette = value
  if (!isHexColor(palette.background) || !isHexColor(palette.text) || !isHexColor(palette.accent)) return true
  const text = contrastRatio(palette.text, palette.background)
  if (text < MIN_CONTRAST) return `تباين الكتابة مع الخلفية ${text.toFixed(1)}:1، ولازم ${MIN_CONTRAST}:1 على الأقل`
  const accent = contrastRatio(palette.accent, palette.background)
  if (accent < 3) return `لون الحجز باهت على الخلفية (${accent.toFixed(1)}:1). اختار درجة أغمق أو أفتح`
  return true
}

export const Appearance: GlobalConfig = {
  slug: 'appearance',
  label: 'المظهر والهوية',
  admin: { group: 'الإعدادات' },
  access: { read: () => true, update: allow('appearance') },
  versions: { max: 30 },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'defaultMode',
          label: 'الوضع الافتراضي للزائر',
          type: 'select',
          defaultValue: 'system',
          options: [
            { value: 'system', label: 'تلقائي حسب الجهاز' },
            { value: 'light', label: 'فاتح' },
            { value: 'dark', label: 'غامق' },
          ],
        },
        { name: 'showThemeToggle', label: 'زرار القمر والشمس', type: 'checkbox', defaultValue: true },
        { name: 'motion', label: 'الحركات', type: 'checkbox', defaultValue: true },
      ],
    },
    { name: 'glassBlur', label: 'شدة الزجاج (px)', type: 'number', min: 8, max: 32, defaultValue: 22 },
    {
      name: 'light',
      label: 'ألوان الوضع الفاتح',
      type: 'group',
      validate: validatePalette,
      fields: [color('background', 'الخلفية', '#F4F1EC'), color('text', 'الكتابة', '#141210'), color('accent', 'لون الحجز', '#7A5A36')],
    },
    {
      name: 'dark',
      label: 'ألوان الوضع الغامق',
      type: 'group',
      validate: validatePalette,
      fields: [color('background', 'الخلفية', '#0B0B0C'), color('text', 'الكتابة', '#F3EFE8'), color('accent', 'لون الحجز', '#D4B88C')],
    },
    {
      type: 'row',
      fields: [
        { name: 'logoLight', label: 'اللوجو للوضع الفاتح (أسود)', type: 'upload', relationTo: 'media' },
        { name: 'logoDark', label: 'اللوجو للوضع الغامق (أبيض)', type: 'upload', relationTo: 'media' },
        { name: 'favicon', label: 'أيقونة المتصفح', type: 'upload', relationTo: 'media' },
      ],
    },
  ],
}
