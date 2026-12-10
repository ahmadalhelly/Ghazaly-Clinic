import type { GlobalConfig } from 'payload'

import { isOwner } from '../access/permissions'

export const Security: GlobalConfig = {
  slug: 'security',
  label: 'الأمان',
  admin: { group: 'الإعدادات', hidden: true },
  access: { read: isOwner, update: isOwner },
  fields: [
    {
      name: 'twoFactorRequired',
      label: 'التحقق بخطوتين إلزامي لكل الفريق',
      type: 'checkbox',
      defaultValue: true,
    },
  ],
}
