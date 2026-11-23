import type { GlobalConfig } from 'payload'

import { allow } from '../access/permissions'
import { secretField } from '../fields/secret'

export const Integrations: GlobalConfig = {
  slug: 'integrations',
  label: 'التكاملات',
  admin: {
    group: 'الإعدادات',
    description: 'مفاتيح المنصات. بتتحفظ متشفرة وما بتظهرش تاني بعد الحفظ. مفاتيح السيرفر الأساسية (Notion وقاعدة البيانات) في ملف البيئة على السيرفر.',
  },
  access: { read: allow('integrations'), update: allow('integrations') },
  fields: [
    secretField('metaConversionsToken', 'Meta Conversions API · Access Token'),
    secretField('tiktokEventsToken', 'TikTok Events API · Access Token'),
    secretField('googleBusinessToken', 'Google Business Profile · Refresh Token'),
    secretField('paymobApiKey', 'Paymob · API Key', 'المرحلة التانية. ممكن تتحط دلوقتي وما تشتغلش غير لما الدفع يتفعل.'),
    secretField('cloudflareApiToken', 'Cloudflare · API Token', 'عشان مسح الكاش بعد كل نشر.'),
  ],
}
