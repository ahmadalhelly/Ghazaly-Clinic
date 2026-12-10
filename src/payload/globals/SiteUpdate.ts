import type { GlobalConfig } from 'payload'

import { isOwner } from '../access/permissions'
import { secretField } from '../fields/secret'

export const SiteUpdate: GlobalConfig = {
  slug: 'site-update',
  label: 'تحديث الموقع',
  admin: { group: 'الإعدادات', hidden: true },
  access: { read: isOwner, update: isOwner },
  fields: [
    secretField(
      'githubToken',
      'GitHub · Fine-grained token',
      'توكن للمستودع ده بس، بصلاحية Actions: Read-only. بيشوف النسخ الجاهزة، ومايقدرش يغيّر أي حاجة.',
    ),
  ],
}
