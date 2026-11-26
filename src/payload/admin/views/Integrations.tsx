import type { AdminViewServerProps } from 'payload'
import type { ReactNode } from 'react'

import { getEnv } from '@/lib/env'
import { GOOGLE_CALLBACK_PATH } from '@/lib/google/oauth'
import { listBookingMonths } from '@/lib/notion/months'

import { can } from '../../access/permissions'
import { ConnectionTest } from '../components/ConnectionTest'
import { loadIntegrationStatus, type Connection } from '../data/integrations'
import { dataOf, fromNotion } from '../data/notion'
import { EditField, EditToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { formatMonth } from '../labels'
import { BrandMark } from '../ui/BrandMark'
import type { BrandName } from '../ui/brand-marks'
import { Intro } from '../ui/Intro'
import { Pill, type Tone } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

type State = Connection | 'later'

const STATE_LABEL: Record<State, { label: string; tone: Tone }> = {
  ok: { label: 'متصل', tone: 'ok' },
  warn: { label: 'محتاج انتباه', tone: 'warn' },
  off: { label: 'مش متصل', tone: 'neutral' },
  later: { label: 'المرحلة 2', tone: 'info' },
}

type CardProps = {
  logo: BrandName | BrandName[] | { text: string }
  name: string
  group: string
  state: State
  text: string
  detail: ReactNode
  action?: ReactNode
  children?: ReactNode
  open?: boolean
}

function Logo({ logo, name }: { logo: CardProps['logo']; name: string }) {
  if (typeof logo === 'object' && 'text' in logo) {
    return (
      <span className="gz-int-logo gz-ltr" aria-hidden="true">
        {logo.text}
      </span>
    )
  }
  const brands = Array.isArray(logo) ? logo : [logo]
  return (
    <span className="gz-int-logos">
      {brands.map((brand) => (
        <BrandMark key={brand} brand={brand} label={name} />
      ))}
    </span>
  )
}

function IntegrationCard({ logo, name, group, state, text, detail, action, children, open }: CardProps) {
  const { label, tone } = STATE_LABEL[state]
  return (
    <section className="gz-int gz-glass">
      <div className="gz-int-top">
        <Logo logo={logo} name={name} />
        <div>
          <b>{name}</b>
          <small>{group}</small>
        </div>
        <Pill tone={tone}>{label}</Pill>
      </div>
      <p>{text}</p>
      {children && (
        <details open={open}>
          <summary>{state === 'off' ? 'اربط' : 'المفاتيح'}</summary>
          <div className="gz-fields">{children}</div>
        </details>
      )}
      <div className="gz-int-foot">
        <span>{detail}</span>
        {action}
      </div>
    </section>
  )
}

export async function IntegrationsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'integrations')) return <Denied {...props} title="التكاملات" />

  const admin = req.payload.config.routes.admin
  const [status, integrations, months, marketing] = await Promise.all([
    loadIntegrationStatus(req),
    req.payload.findGlobal({ slug: 'integrations', depth: 0, req }),
    fromNotion('booking months', listBookingMonths),
    req.payload.findGlobal({ slug: 'marketing', depth: 0, req }),
  ])
  const monthCount = dataOf(months)?.length ?? 0
  const latestMonth = dataOf(months)?.[0]
  const redirectUri = new URL(GOOGLE_CALLBACK_PATH, getEnv().SITE_URL).toString()
  const viaN8n = status.n8n === 'ok' ? 'ok' : 'off'

  return (
    <AdminPage {...props}>
      <Intro title="التكاملات" lead="كل منصة مربوطة ليها كارت. المفاتيح بتتحط مرة واحدة ومتشفرة على السيرفر، وما بتظهرش تاني." />
      <EditScope>
        <div className="gz-int-grid">
          <IntegrationCard
            logo="notion"
            name="Notion"
            group="بيانات العيادة"
            state={status.notion}
            open={status.notion === 'off'}
            text="المواعيد والإجازات والأسعار والفروع والحجوزات. اللوحة بتقرا وبتكتب فيه مباشرة."
            detail={status.notion === 'ok' ? 'التوكن متحفظ متشفر' : 'من notion.so/profile/integrations'}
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
              hint="اعمل Internal Integration وانسخ الـ Secret. بعدها افتح المواعيد والإجازات والأسعار و«Booking List Sheets» واختار Connections وضيفها."
            />
            <p className="gz-int-note">
              {latestMonth
                ? `شيت الحجز: ${formatMonth(latestMonth.key)} · بيتسحب لوحده كل شهر من «Monthly Booking List» ومعاه هيستوري ${monthCount} شهر`
                : 'شيت الحجز بيتسحب لوحده كل شهر من «Monthly Booking List» أول ما الـ Integration يتضاف على «Booking List Sheets».'}
            </p>
          </IntegrationCard>

          <IntegrationCard
            logo="n8n"
            name="n8n · نور"
            group="الأتمتة"
            state={status.n8n}
            open={status.n8n === 'off'}
            text="استقبال الحجز، تأكيد واتساب، إشعار تليجرام، واسترجاع اللي ماكملش."
            detail="بيستقبل كل أحداث الموقع على Webhook واحد"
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
              hint="16 حرف على الأقل، ونفس القيمة في n8n."
            />
          </IntegrationCard>

          <IntegrationCard
            logo="whatsapp"
            name="WhatsApp"
            group="الرسائل"
            state={viaN8n}
            text="تأكيد الحجز، تذكير قبلها بيوم، ومتابعة ما بعد العملية."
            detail="Evolution API عن طريق n8n"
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
            text="حجز جديد، إلغاء، عميل مهم، تكامل واقف، والتقرير الأسبوعي."
            detail="جروب الفريق عن طريق n8n"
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
            text="دخول الفريق بحساب جوجل، ونسخة احتياطية على Drive."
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
            <EditToggle
              slug="integrations"
              path="googleSignInEnabled"
              label="اسمح للفريق يدخل بحساب جوجل"
              checked={integrations.googleSignInEnabled}
            />
          </IntegrationCard>

          <IntegrationCard
            logo="googleanalytics"
            name="Google Analytics 4"
            group="التحليلات"
            state={status.ga4}
            text="الزيارات والأحداث، وأرقامها بتظهر في الرئيسية والتقارير."
            detail={marketing.ga4Id || marketing.gtmId || 'الـ ID من التسويق والحملات'}
            action={
              <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/marketing`}>
                {status.ga4 === 'ok' ? 'عدّل' : 'اربط'}
              </a>
            }
          />

          <IntegrationCard
            logo="meta"
            name="Meta Pixel + CAPI"
            group="الإعلانات"
            state={status.meta}
            text="تتبع الحجز من المتصفح ومن السيرفر عشان الحملات تتحسن على الحجز الفعلي."
            detail={
              status.meta === 'warn'
                ? marketing.metaPixelId
                  ? 'البكسل شغال · CAPI محتاج توكن'
                  : 'التوكن موجود · البكسل ناقص'
                : 'البكسل من التسويق والتوكن هنا'
            }
            action={<ConnectionTest service="meta" />}
          >
            <EditField
              slug="integrations"
              path="metaConversionsToken"
              kind="secret"
              label="Conversions API · Access Token"
              value={integrations.metaConversionsToken}
              dir="ltr"
            />
          </IntegrationCard>

          <IntegrationCard
            logo="tiktok"
            name="TikTok Pixel"
            group="الإعلانات"
            state={status.tiktok}
            text="تتبع حملات تيك توك بنفس أحداث الموقع."
            detail="البكسل من التسويق والتوكن هنا"
          >
            <EditField
              slug="integrations"
              path="tiktokEventsToken"
              kind="secret"
              label="Events API · Access Token"
              value={integrations.tiktokEventsToken}
              dir="ltr"
            />
          </IntegrationCard>

          <IntegrationCard
            logo="googlemaps"
            name="Google Business"
            group="السمعة"
            state={status.googleBusiness}
            text="التقييمات وعرضها على الموقع، ومزامنة مواعيد الفروع."
            detail="Refresh Token"
          >
            <EditField
              slug="integrations"
              path="googleBusinessToken"
              kind="secret"
              label="Refresh Token"
              value={integrations.googleBusinessToken}
              dir="ltr"
            />
          </IntegrationCard>

          <IntegrationCard
            logo={{ text: 'PM' }}
            name="Paymob"
            group="الدفع"
            state={status.paymob === 'ok' ? 'ok' : 'later'}
            text="دفع الكشف أو العربون، والمعاملات والاسترداد من اللوحة."
            detail="ممكن يتحط دلوقتي ويشتغل مع تفعيل الدفع"
            action={<ConnectionTest service="paymob" />}
          >
            <EditField slug="integrations" path="paymobApiKey" kind="secret" label="API Key" value={integrations.paymobApiKey} dir="ltr" />
          </IntegrationCard>

          <IntegrationCard
            logo="cloudflare"
            name="Cloudflare"
            group="الاستضافة"
            state={status.cloudflare}
            text="مسح الكاش بعد كل نشر، ووضع الحماية وقت الهجمات."
            detail="API Token بصلاحية Purge Cache بس"
            action={<ConnectionTest service="cloudflare" />}
          >
            <EditField
              slug="integrations"
              path="cloudflareApiToken"
              kind="secret"
              label="API Token"
              value={integrations.cloudflareApiToken}
              dir="ltr"
            />
          </IntegrationCard>

          <IntegrationCard
            logo="meta"
            name="Meta Ads · Lead Ads"
            group="الإعلانات"
            state="later"
            text="أرقام الحملات وتكلفة الحجز، وفورم الإعلان يدخل العملاء مباشرة."
            detail="بعد إطلاق الموقع"
          />
          <IntegrationCard
            logo={['facebook', 'instagram']}
            name="Facebook · Instagram"
            group="السوشيال"
            state={integrations.metaPageToken ? 'ok' : 'off'}
            text="سحب ريلز الصفحة وإنستجرام المربوط بيها بغلافها، وتختار منها اللي يتنشر على الموقع."
            detail={integrations.metaPageToken ? 'التوكن متحفظ متشفر' : 'من Meta Business Suite · Page access token'}
            action={<ConnectionTest service="social" />}
          >
            <EditField
              slug="integrations"
              path="metaPageToken"
              kind="secret"
              label="Page Access Token"
              value={integrations.metaPageToken}
              dir="ltr"
              hint="توكن طويل المدة للصفحة بصلاحيات pages_read_engagement و instagram_basic."
            />
          </IntegrationCard>
          <IntegrationCard logo="youtube" name="YouTube" group="السوشيال" state="later" text="سحب الشورتس لقسم الريلز." detail="بعد إطلاق الموقع" />
          <IntegrationCard
            logo="googlesearchconsole"
            name="Search Console"
            group="السيو"
            state="later"
            text="كلمات البحث اللي بتجيب زيارات، والصفحات اللي فيها مشاكل."
            detail="بعد إطلاق الموقع"
          />
          <IntegrationCard
            logo="claude"
            name="Claude"
            group="الكتابة"
            state="later"
            text="مساعد كتابة: وصف عملية، كابشن، ترجمة، وملخص محادثة."
            detail="بعد إطلاق الموقع"
          />
        </div>
      </EditScope>
    </AdminPage>
  )
}
