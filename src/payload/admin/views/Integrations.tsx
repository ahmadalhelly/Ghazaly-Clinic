import type { AdminViewServerProps } from 'payload'
import type { ReactNode } from 'react'

import { WRITING_MODEL_NAME, WRITING_MODELS } from '@/domain/writing'
import { getEnv } from '@/lib/env'
import { GOOGLE_CALLBACK_PATH } from '@/lib/google/oauth'
import { listBookingMonths } from '@/lib/notion/months'

import { can } from '../../access/permissions'
import { ConnectionTest } from '../components/ConnectionTest'
import { loadIntegrationStatus, type Connection } from '../data/integrations'
import { dataOf, fromNotion } from '../data/notion'
import { EditField, EditSegment, EditToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { formatMonth } from '../labels'
import { BrandMark } from '../ui/BrandMark'
import { Titled } from '../ui/Help'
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
          <b>
            <Titled help={text}>{name}</Titled>
          </b>
          <small>{group}</small>
        </div>
        <Pill tone={tone}>{label}</Pill>
      </div>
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
      <Intro title="التكاملات" help="لكل منصة مرتبطة بطاقة خاصة. تُدخل المفاتيح مرة واحدة وتُحفظ مشفرة على الخادم ولا تُعرض بعد ذلك." />
      <EditScope>
        <div className="gz-int-grid">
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
            text="الزيارات والأحداث، وتظهر أرقامها في الرئيسية والتقارير."
            detail={marketing.ga4Id || marketing.gtmId || 'يُضاف الـ ID من صفحة التسويق والحملات'}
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
            text="تتبع الحجوزات من المتصفح ومن الخادم، لتحسين أداء الحملات بناءً على الحجوزات الفعلية."
            detail={
              status.meta === 'warn'
                ? marketing.metaPixelId
                  ? 'البكسل يعمل · CAPI يحتاج توكن'
                  : 'التوكن موجود · رقم البكسل غير مضاف'
                : 'رقم البكسل من صفحة التسويق، والتوكن هنا'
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
            text="تتبع حملات تيك توك بأحداث الموقع نفسها."
            detail="رقم البكسل من صفحة التسويق، والتوكن هنا"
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
            text="عرض التقييمات على الموقع، ومزامنة مواعيد عمل الفروع."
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
            text="نتائج الحملات وتكلفة الحجز، وإضافة عملاء نماذج الإعلانات مباشرة."
            detail="بعد إطلاق الموقع"
          />
          <IntegrationCard
            logo={['facebook', 'instagram']}
            name="Facebook · Instagram"
            group="السوشيال"
            state={integrations.metaPageToken ? 'ok' : 'off'}
            text="استيراد ريلز الصفحة وحساب إنستجرام المرتبط بها مع أغلفتها، واختيار ما يُنشر على الموقع."
            detail={integrations.metaPageToken ? 'التوكن محفوظ ومشفر' : 'من Meta Business Suite · Page access token'}
            action={<ConnectionTest service="social" />}
          >
            <EditField
              slug="integrations"
              path="metaPageToken"
              kind="secret"
              label="Page Access Token"
              value={integrations.metaPageToken}
              dir="ltr"
              hint="توكن صفحة طويل المدة بصلاحيات pages_read_engagement و instagram_basic، ولعرض المشاهدات: read_insights و instagram_manage_insights."
            />
          </IntegrationCard>
          <IntegrationCard logo="youtube" name="YouTube" group="السوشيال" state="later" text="استيراد فيديوهات Shorts إلى قسم الريلز." detail="بعد إطلاق الموقع" />
          <IntegrationCard
            logo="googlesearchconsole"
            name="Search Console"
            group="السيو"
            state="later"
            text="كلمات البحث التي تجلب الزيارات، والصفحات التي بها مشكلات."
            detail="بعد إطلاق الموقع"
          />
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
            <EditField slug="integrations" path="anthropicApiKey" kind="secret" label="API Key" value={integrations.anthropicApiKey} dir="ltr" placeholder="sk-ant-…" />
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
        </div>
      </EditScope>
    </AdminPage>
  )
}
