import type { BookingMonth } from '@/domain/booking'
import { getEnv } from '@/lib/env'
import { GOOGLE_CALLBACK_PATH } from '@/lib/google/oauth'
import type { Integration, Marketing } from '@/payload-types'

import { ConnectionTest } from '../../components/ConnectionTest'
import type { IntegrationStatus } from '../../data/integrations'
import { EditField, EditToggle } from '../../edit/fields'
import { formatMonth } from '../../labels'
import { IntegrationCard } from './IntegrationCard'

type Props = { status: IntegrationStatus; integrations: Integration; marketing: Marketing; admin: string; months: BookingMonth[] | null }

export function ClinicCards({ status, integrations, admin, months }: Props) {
  const monthCount = months?.length ?? 0
  const latestMonth = months?.[0]
  const redirectUri = new URL(GOOGLE_CALLBACK_PATH, getEnv().SITE_URL).toString()
  const viaN8n = status.n8n === 'ok' ? 'ok' : 'off'

  return (
    <>
      <IntegrationCard
        logo="notion"
        name="Notion"
        group="بيانات العيادة"
        state={status.notion}
        open={status.notion === 'off'}
        text="المواعيد والإجازات والأسعار والفروع والحجوزات. تقرأ اللوحة منه وتكتب فيه مباشرة."
        detail={status.notion === 'ok' ? 'التوكن محفوظ ومشفر' : 'من notion.so/profile/integrations'}
        action={<ConnectionTest service="notion" />}
      >
        <EditField
          slug="integrations"
          path="notionToken"
          kind="secret"
          label="Internal Integration Secret"
          value={integrations.notionToken}
          dir="ltr"
          placeholder="ntn_…"
          hint="أنشئ Internal Integration وانسخ الـ Secret، ثم افتح صفحات المواعيد والإجازات والأسعار و«Booking List Sheets» واختر Connections وأضفه."
        />
        <p className="gz-int-note">
          {latestMonth
            ? `جدول الحجز الحالي: ${formatMonth(latestMonth.key)} · يُستورد تلقائيًا كل شهر من «Monthly Booking List» مع سجل ${monthCount} شهر`
            : 'يُستورد جدول الحجز تلقائيًا كل شهر من «Monthly Booking List» بعد إضافة الـ Integration إلى «Booking List Sheets».'}
        </p>
      </IntegrationCard>

      <IntegrationCard
        logo="n8n"
        name="n8n · نور"
        group="الأتمتة"
        state={status.n8n}
        open={status.n8n === 'off'}
        text="استقبال الحجوزات، وتأكيدها على واتساب، وإشعارات تليجرام، واسترجاع الحجوزات غير المكتملة."
        detail="يستقبل جميع أحداث الموقع عبر Webhook واحد"
        action={<ConnectionTest service="n8n" />}
      >
        <EditField
          slug="integrations"
          path="n8nWebhookBase"
          label="رابط الـ Webhook الأساسي"
          value={integrations.n8nWebhookBase}
          dir="ltr"
          placeholder="https://…/webhook"
        />
        <EditField
          slug="integrations"
          path="n8nWebhookSecret"
          kind="secret"
          label="كلمة سر الـ Webhook"
          value={integrations.n8nWebhookSecret}
          dir="ltr"
          hint="16 حرفًا على الأقل، وبنفس القيمة المحفوظة في n8n."
        />
      </IntegrationCard>

      <IntegrationCard
        logo="whatsapp"
        name="WhatsApp"
        group="الرسائل"
        state={viaN8n}
        text="تأكيد الحجز، والتذكير قبل الموعد بيوم، والمتابعة بعد العملية."
        detail="Evolution API عبر n8n"
        action={
          <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/notifications`}>
            القوالب
          </a>
        }
      />

      <IntegrationCard
        logo="telegram"
        name="Telegram"
        group="الرسائل"
        state={viaN8n}
        text="الحجوزات الجديدة، والإلغاء، والعملاء المهمون، وتوقف التكاملات، والتقرير الأسبوعي."
        detail="مجموعة الفريق عبر n8n"
        action={
          <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/notifications`}>
            مين يستلم إيه
          </a>
        }
      />

      <IntegrationCard
        logo="google"
        name="حساب جوجل"
        group="الدخول والنسخ الاحتياطي"
        state={status.google}
        text="دخول الفريق بحساب Google، والنسخ الاحتياطي على Google Drive."
        detail={<span className="gz-ltr">{redirectUri}</span>}
      >
        <EditField slug="integrations" path="googleClientId" label="Client ID" value={integrations.googleClientId} dir="ltr" />
        <EditField
          slug="integrations"
          path="googleClientSecret"
          kind="secret"
          label="Client Secret"
          value={integrations.googleClientSecret}
          dir="ltr"
        />
        <EditToggle slug="integrations" path="googleSignInEnabled" label="اسمح للفريق يدخل بحساب جوجل" checked={integrations.googleSignInEnabled} />
      </IntegrationCard>
    </>
  )
}
