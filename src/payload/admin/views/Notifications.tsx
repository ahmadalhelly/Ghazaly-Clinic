import type { AdminViewServerProps } from 'payload'

import { can } from '../../access/permissions'
import { EditField, EditToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { AdminPage, Denied } from './AdminPage'

const TEMPLATES = [
  { name: 'bookingConfirmed', label: 'تأكيد الحجز' },
  { name: 'reminderDayBefore', label: 'تذكير قبلها بيوم' },
  { name: 'bookingRescheduled', label: 'تأجيل الحجز' },
  { name: 'bookingCancelled', label: 'إلغاء الحجز' },
  { name: 'draftRecovery', label: 'حجز ماكملش' },
  { name: 'consentRequest', label: 'طلب موافقة نشر صور' },
  { name: 'postOpDay7', label: 'متابعة بعد العملية · اليوم 7' },
] as const

const ROUTES = [
  { name: 'newBooking', label: 'حجز جديد', sub: 'جروب الاستقبال' },
  { name: 'cancellation', label: 'إلغاء أو تأجيل', sub: 'جروب الاستقبال' },
  { name: 'decidedPatient', label: 'عميل قرر يعمل العملية', sub: 'المدير' },
  { name: 'integrationDown', label: 'تكامل وقف', sub: 'المدير' },
  { name: 'weeklyReport', label: 'التقرير الأسبوعي', sub: 'المدير والدكتور · الأحد الصبح' },
] as const

export async function NotificationsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'notifications')) return <Denied {...props} title="الإشعارات والرسائل" />

  const settings = await req.payload.findGlobal({ slug: 'notifications', depth: 0, locale: 'ar', req })

  return (
    <AdminPage {...props}>
      <Intro
        title="الإشعارات والرسائل"
        lead="قوالب واتساب للمرضى وإشعارات تليجرام للفريق. الكلمات بين { } بتتملى تلقائياً: {الاسم} {اليوم} {الساعة} {الفرع} {الخريطة} {الرابط}"
      />
      <EditScope>
        <div className="gz-grid">
          <Card title="قوالب واتساب" sub="بتتبعت من رقم العيادة عن طريق n8n" span={7}>
            <div className="gz-fields gz-fields--stack">
              {TEMPLATES.map((template) => (
                <EditField
                  key={template.name}
                  slug="notifications"
                  path={`whatsapp.${template.name}`}
                  kind="area"
                  label={template.label}
                  value={settings.whatsapp?.[template.name]}
                />
              ))}
            </div>
          </Card>
          <Card title="تليجرام للفريق" sub="مين يستلم إيه" span={5}>
            {ROUTES.map((route) => (
              <EditToggle
                key={route.name}
                slug="notifications"
                path={`telegram.${route.name}`}
                label={route.label}
                sub={route.sub}
                checked={settings.telegram?.[route.name]}
              />
            ))}
          </Card>
        </div>
      </EditScope>
    </AdminPage>
  )
}
