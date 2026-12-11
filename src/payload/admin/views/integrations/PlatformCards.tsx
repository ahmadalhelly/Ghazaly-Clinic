import { WRITING_MODEL_NAME, WRITING_MODELS } from '@/domain/writing'
import type { Integration, Marketing } from '@/payload-types'

import { ConnectionTest } from '../../components/ConnectionTest'
import type { IntegrationStatus } from '../../data/integrations'
import { EditField, EditSegment } from '../../edit/fields'
import { Titled } from '../../ui/Help'
import { IntegrationCard } from './IntegrationCard'

type Props = { status: IntegrationStatus; integrations: Integration; marketing: Marketing; admin: string }

export function PlatformCards({ status, integrations }: Props) {
  return (
    <>
      <IntegrationCard
        logo={{ text: 'PM' }}
        name="Paymob"
        group="الدفع"
        state={status.paymob === 'ok' ? 'ok' : 'later'}
        text="دفع رسوم الكشف أو العربون، وإدارة المعاملات والاسترداد من اللوحة."
        detail="يمكن إضافته الآن، ويعمل عند تفعيل الدفع"
        action={<ConnectionTest service="paymob" />}
      >
        <EditField slug="integrations" path="paymobApiKey" kind="secret" label="API Key" value={integrations.paymobApiKey} dir="ltr" />
      </IntegrationCard>

      <IntegrationCard
        logo="cloudflare"
        name="Cloudflare"
        group="الاستضافة"
        state={status.cloudflare}
        text="مسح الذاكرة المؤقتة بعد كل نشر، وتفعيل وضع الحماية عند الهجمات."
        detail="API Token بصلاحية Purge Cache فقط"
        action={<ConnectionTest service="cloudflare" />}
      >
        <EditField slug="integrations" path="cloudflareApiToken" kind="secret" label="API Token" value={integrations.cloudflareApiToken} dir="ltr" />
      </IntegrationCard>

      <IntegrationCard
        logo="claude"
        name="Claude"
        group="الكتابة"
        state={status.claude}
        open={status.claude === 'off'}
        text="مساعد كتابة لصياغة المحتوى وترجمته وكتابة عنوان ووصف جوجل، من صفحة «مساعد الكتابة»."
        detail={status.claude === 'ok' ? 'المفتاح محفوظ ومشفر' : 'من platform.claude.com · API Keys'}
        action={<ConnectionTest service="claude" />}
      >
        <EditField
          slug="integrations"
          path="anthropicApiKey"
          kind="secret"
          label="API Key"
          value={integrations.anthropicApiKey}
          dir="ltr"
          placeholder="sk-ant-…"
        />
        <div className="gz-field">
          <span>
            <Titled help="Opus الأدق في الصياغة، وSonnet أسرع، وHaiku الأقل تكلفة.">الموديل</Titled>
          </span>
          <EditSegment
            slug="integrations"
            path="writingModel"
            label="الموديل"
            value={integrations.writingModel}
            options={WRITING_MODELS.map((value) => ({ value, label: WRITING_MODEL_NAME[value] }))}
          />
        </div>
        <EditField
          slug="integrations"
          path="writingStyle"
          kind="area"
          label="أسلوب العيادة في الكتابة"
          value={integrations.writingStyle}
          maxLength={1500}
          hint="تعليمات تُرسل مع كل طلب، مثل الكلمات المفضلة أو الممنوعة."
        />
      </IntegrationCard>
    </>
  )
}
