import type { GlobalConfig, TextareaField } from 'payload'

import { allow } from '../access/permissions'

const PLACEHOLDERS = '{الاسم} {اليوم} {الساعة} {الفرع} {الخريطة} {الرابط}'

const template = (name: string, label: string, defaultValue: string): TextareaField => ({
  name,
  label,
  type: 'textarea',
  required: true,
  localized: true,
  defaultValue,
  admin: { description: `الكلمات اللي بتتملى لوحدها: ${PLACEHOLDERS}` },
})

const route = (name: string, label: string) => ({
  name,
  label,
  type: 'checkbox' as const,
  defaultValue: true,
})

export const Notifications: GlobalConfig = {
  slug: 'notifications',
  label: 'الرسائل والإشعارات',
  admin: { group: 'الإعدادات', description: 'تُرسل رسائل واتساب للمرضى من رقم العيادة عبر n8n.' },
  access: { read: allow('notifications'), update: allow('notifications') },
  versions: { max: 50 },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'واتساب للمرضى',
          name: 'whatsapp',
          fields: [
            template('bookingConfirmed', 'تأكيد الحجز', 'أهلاً {الاسم}، حجزك اتأكد يوم {اليوم} الساعة {الساعة} في {الفرع}. العنوان: {الخريطة}'),
            template('bookingRescheduled', 'تأجيل الحجز', 'أهلاً {الاسم}، ميعادك اتنقل ليوم {اليوم} الساعة {الساعة} في {الفرع}.'),
            template('bookingCancelled', 'إلغاء الحجز', 'أهلاً {الاسم}، حجزك يوم {اليوم} اتلغى. لو حابب تحجز ميعاد تاني ابعتلنا هنا.'),
            template('reminderDayBefore', 'تذكير قبلها بيوم', 'فكرة بس يا {الاسم}: ميعادك بكرة الساعة {الساعة} في {الفرع}.'),
            template('draftRecovery', 'حجز ماكملش', 'أهلاً {الاسم}، شفنا إنك كنت بتحجز كشف ومكملتش. تحب أكملك الحجز؟ أقرب ميعاد {اليوم}.'),
            template(
              'consentRequest',
              'طلب موافقة نشر صور',
              'أهلاً {الاسم}، الدكتور حابب ينشر صور قبل وبعد لحالتك من غير ما يبان وشك أو اسمك. تقدر توافق أو ترفض من هنا: {الرابط}',
            ),
            template('postOpDay7', 'متابعة بعد العملية · اليوم 7', 'إزيك يا {الاسم}؟ النهارده أسبوع من العملية. ابعتلنا لو عندك أي سؤال.'),
          ],
        },
        {
          label: 'تليجرام للفريق',
          name: 'telegram',
          fields: [
            route('newBooking', 'حجز جديد'),
            route('cancellation', 'إلغاء أو تأجيل'),
            route('decidedPatient', 'عميل قرر يعمل العملية'),
            route('integrationDown', 'تكامل وقف'),
            route('weeklyReport', 'التقرير الأسبوعي'),
          ],
        },
      ],
    },
  ],
}
