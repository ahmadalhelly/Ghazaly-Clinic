import type { GlobalConfig } from 'payload'

import { GOOGLE_CALLBACK_PATH } from '@/lib/google/oauth'
import { getEnv } from '@/lib/env'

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
    {
      type: 'collapsible',
      label: 'حساب جوجل (الدخول والنسخ الاحتياطي)',
      admin: {
        description: `من Google Cloud Console اعمل OAuth Client من نوع Web application، وحط الـ Redirect URI ده بالظبط: ${new URL(GOOGLE_CALLBACK_PATH, getEnv().SITE_URL).toString()}`,
      },
      fields: [
        { name: 'googleClientId', label: 'Client ID', type: 'text', admin: { autoComplete: 'off' } },
        secretField('googleClientSecret', 'Client Secret'),
        {
          name: 'googleSignInEnabled',
          label: 'اسمح للفريق يدخل بحساب جوجل',
          type: 'checkbox',
          defaultValue: false,
          admin: { description: 'بيدخل بس اللي إيميله متسجل في المستخدمين. محدش بيتعمله حساب جديد من جوجل.' },
        },
      ],
    },
    secretField('metaConversionsToken', 'Meta Conversions API · Access Token'),
    secretField('tiktokEventsToken', 'TikTok Events API · Access Token'),
    secretField('googleBusinessToken', 'Google Business Profile · Refresh Token'),
    secretField('paymobApiKey', 'Paymob · API Key', 'المرحلة التانية. ممكن تتحط دلوقتي وما تشتغلش غير لما الدفع يتفعل.'),
    secretField('cloudflareApiToken', 'Cloudflare · API Token', 'عشان مسح الكاش بعد كل نشر.'),
  ],
}
