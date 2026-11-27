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
  { name: 'newBooking', label: 'حجز جديد', sub: 'مجموعة الاستقبال' },
  { name: 'cancellation', label: 'إلغاء أو تأجيل', sub: 'مجموعة الاستقبال' },
  { name: 'decidedPatient', label: 'عميل قرر إجراء العملية', sub: 'المدير' },
  { name: 'integrationDown', label: 'توقف أحد التكاملات', sub: 'المدير' },
  { name: 'weeklyReport', label: 'التقرير الأسبوعي', sub: 'المدير والدكتور، صباح كل أحد' },
] as const

export async function NotificationsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'notifications')) return <Denied {...props} title="الإشعارات والرسائل" />

  const settings = await req.payload.findGlobal({ slug: 'notifications', depth: 0, locale: 'ar', req })

  return (
    <AdminPage {...props}>
      <Intro
        title="الإشعارات والرسائل"
        help="قوالب رسائل واتساب للمرضى وإشعارات تليجرام للفريق. تُستبدل الكلمات بين { } تلقائيًا: {الاسم} {اليوم} {الساعة} {الفرع} {الخريطة} {الرابط}"
      />
      <EditScope>
        <div className="gz-grid">
          <Card title="قوالب واتساب" help="تُرسل من رقم العيادة عبر n8n." span={7}>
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
          <Card title="تليجرام للفريق" help="حدد الإشعارات التي تصل إلى كل مجموعة." span={5}>
            {ROUTES.map((route) => (
              <EditToggle
                key={route.name}
                slug="notifications"
                path={`telegram.${route.name}`}
                label={route.label}
                help={`يُرسل إلى: ${route.sub}`}
                checked={settings.telegram?.[route.name]}
              />
            ))}
          </Card>
        </div>
      </EditScope>
    </AdminPage>
  )
}
