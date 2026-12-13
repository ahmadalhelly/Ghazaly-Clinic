import type { GlobalConfig } from 'payload'

import { WRITING_MODEL_LABEL, WRITING_MODELS } from '@/domain/writing'
import { GOOGLE_CALLBACK_PATH } from '@/lib/google/oauth'
import { getEnv } from '@/lib/env'

import { allow } from '../access/permissions'
import { secretField } from '../fields/secret'
import { forgetNotionToken } from '@/lib/notion/token'

export const Integrations: GlobalConfig = {
  slug: 'integrations',
  label: 'التكاملات',
  admin: {
    group: 'الإعدادات',
    description: 'مفاتيح المنصات. تُحفظ مشفرة ولا تُعرض بعد الحفظ.',
  },
  access: { read: allow('integrations'), update: allow('integrations') },
  hooks: { afterChange: [() => forgetNotionToken()] },
  fields: [
    {
      type: 'collapsible',
      label: 'نوشن (الحجوزات والمواعيد والأسعار)',
      admin: {
        description:
          'من notion.so/profile/integrations اعمل Internal Integration وانسخ الـ Secret اللي بيبدأ بـ ntn_. بعدها افتح كل جدول في نوشن (المواعيد، الإجازات، الأسعار، حجوزات الشهر) واختار Connections وضيف الـ Integration دي.',
      },
      fields: [secretField('notionToken', 'Internal Integration Secret')],
    },
    {
      type: 'collapsible',
      label: 'n8n · نور (واتساب وتليجرام)',
      admin: {
        description: 'رابط الـ Webhook الذي يستقبل أحداث الموقع (الحجز، واسترجاع العملاء، والموافقات) وكلمة السر التي يتحقق منها n8n.',
      },
      fields: [
        {
          name: 'n8nWebhookBase',
          label: 'رابط الـ Webhook الأساسي',
          type: 'text',
          admin: { placeholder: 'https://n8n.example.com/webhook', autoComplete: 'off' },
          validate: (value: string | null | undefined) => !value || /^https:\/\/[^\s/$.?#][^\s]*$/.test(value) || 'لازم رابط كامل بيبدأ بـ https://',
        },
        secretField('n8nWebhookSecret', 'كلمة سر الـ Webhook', '16 حرف على الأقل، ونفس القيمة متسجلة في n8n.'),
      ],
    },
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
          admin: { description: 'يُسمح بالدخول للبريد المسجل في المستخدمين فقط، ولا تُنشأ حسابات جديدة عبر Google.' },
        },
      ],
    },
    secretField('metaConversionsToken', 'Meta Conversions API · Access Token'),
    secretField(
      'metaPageToken',
      'Facebook Page · Access Token',
      'توكن الصفحة بصلاحيات pages_read_engagement و instagram_basic. بيسحب ريلز فيسبوك وإنستجرام المربوط بالصفحة.',
    ),
    {
      type: 'collapsible',
      label: 'ميتا · الحسابات الإعلانية (المصروفات)',
      admin: {
        description:
          'من Business Settings في DM Solutions اعمل System User، واديله الحسابات الإعلانية، واعمل له توكن بصلاحية ads_read. اللوحة بتقرا منه الشحن والمدفوع بكارت بنكي وبتقارنهم بشيت المصروفات في نوشن.',
      },
      fields: [
        secretField('metaAdsToken', 'System User · Access Token'),
        {
          name: 'metaAdAccounts',
          label: 'الحسابات المربوطة',
          type: 'textarea',
          maxLength: 2000,
          admin: {
            description: 'سطر لكل حساب: رقم الحساب الإعلاني = اسمه في عمود @ في نوشن.',
            placeholder: '1348267979391371 = Ghazaly Clinic EGP2\n2390259507790144 = Ghazaly Clinic EGP\n835702218351153 = EGP ACC',
          },
        },
        {
          name: 'metaAutoAdd',
          label: 'ضيف الشحن والمدفوع بكارت بنكي اللي ناقص في نوشن لوحده',
          type: 'checkbox',
          defaultValue: false,
          admin: { description: 'سيبها مقفولة لحد ما تراجع الفروقات في صفحة التقارير المالية أول مرة.' },
        },
        {
          name: 'metaBillingScope',
          label: 'إيه اللي يتقارن من ميتا',
          type: 'select',
          defaultValue: 'auto',
          options: [
            { value: 'auto', label: 'حسب طريقة دفع الحساب' },
            { value: 'funding', label: 'الشحن بس' },
            { value: 'charge', label: 'المدفوع بكارت بنكي بس' },
            { value: 'both', label: 'الشحن والمدفوع بكارت بنكي' },
          ],
        },
        {
          name: 'metaIgnoreFees',
          label: 'تجاهل رسوم الدفع',
          type: 'checkbox',
          defaultValue: true,
          admin: { description: 'فرق صغير بالجنيه بين ميتا ونوشن بيتحسب رسوم لمقدم خدمة الدفع ومش بيطلع فرق.' },
        },
        {
          name: 'metaFeeLimit',
          label: 'أقصى رسوم بالجنيه',
          type: 'number',
          defaultValue: 20,
          min: 0,
          max: 500,
        },
      ],
    },
    secretField('tiktokEventsToken', 'TikTok Events API · Access Token'),
    secretField('googleBusinessToken', 'Google Business Profile · Refresh Token'),
    secretField('paymobApiKey', 'Paymob · API Key', 'المرحلة التانية. ممكن تتحط دلوقتي وما تشتغلش غير لما الدفع يتفعل.'),
    secretField('cloudflareApiToken', 'Cloudflare · API Token', 'عشان مسح الكاش بعد كل نشر.'),
    {
      type: 'collapsible',
      label: 'Claude · مساعد الكتابة',
      fields: [
        secretField('anthropicApiKey', 'Claude API Key', 'من platform.claude.com، صفحة API Keys. المفتاح بيبدأ بـ sk-ant-.'),
        {
          name: 'writingModel',
          label: 'الموديل',
          type: 'select',
          defaultValue: 'opus',
          options: WRITING_MODELS.map((value) => ({ value, label: WRITING_MODEL_LABEL[value] })),
        },
        {
          name: 'writingStyle',
          label: 'أسلوب العيادة في الكتابة',
          type: 'textarea',
          maxLength: 1500,
          admin: { description: 'ملاحظات بتتبعت مع كل طلب، زي الكلمات اللي بتفضلوها أو اللي ما تتقالش.' },
        },
      ],
    },
  ],
}
