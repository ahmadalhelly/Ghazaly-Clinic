import type { AdminViewServerProps } from 'payload'

import { getEnv } from '@/lib/env'

import { can } from '../../access/permissions'
import { UtmBuilder } from '../components/UtmBuilder'
import { EditField, EditMultiToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { formatDay } from '../labels'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Empty, Pill, type Tone } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'
import { Titled } from '../ui/Help'

const PIXELS = [
  { path: 'metaPixelId', label: 'Meta Pixel', example: '1234567890123456', live: true },
  { path: 'gtmId', label: 'Google Tag Manager', example: 'GTM-ABC1234', live: false },
  { path: 'ga4Id', label: 'Google Analytics 4', example: 'G-ABC123DEF4', live: false },
  { path: 'tiktokPixelId', label: 'TikTok Pixel', example: 'C1ABCDEF2GHIJKL3MNOP', live: false },
  { path: 'snapPixelId', label: 'Snapchat Pixel', example: 'uuid', live: false },
] as const

// Only Meta's code is on the site so far; the other ids are kept for when theirs is added.
function pixelState(id: string | null | undefined, live: boolean): { tone: Tone; label: string } {
  if (!id) return { tone: 'neutral', label: 'مش متحط' }
  return live ? { tone: 'ok', label: 'شغال' } : { tone: 'warn', label: 'محفوظ بس' }
}

const EVENTS = [
  { value: 'ViewContent', label: 'زيارة صفحة عملية', hint: 'ViewContent' },
  { value: 'InitiateCheckout', label: 'فتح شيت الحجز', hint: 'InitiateCheckout' },
  { value: 'Schedule', label: 'حجز تم', hint: 'Schedule' },
  { value: 'Contact', label: 'ضغط واتساب', hint: 'Contact' },
  { value: 'Lead', label: 'ضغط حجز أو واتساب من محادثة نور', hint: 'Lead' },
]

type Toggleable = { id?: string | null; title: string; enabled?: boolean | null; detail: string }

function Switchboard({ items, empty, href }: { items: Toggleable[]; empty: string; href: string }) {
  if (items.length === 0) return <Empty title={empty} />
  return (
    <div className="gz-list">
      {items.map((item) => (
        <a key={item.id ?? item.title} className="gz-list-row" href={href}>
          <span className="gz-grow">
            <b>{item.title}</b>
            <small>{item.detail}</small>
          </span>
          <Pill tone={item.enabled ? 'ok' : 'neutral'}>{item.enabled ? 'شغال' : 'متوقف'}</Pill>
        </a>
      ))}
    </div>
  )
}

export async function MarketingView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'marketing')) return <Denied {...props} title="التسويق والحملات" />

  const admin = req.payload.config.routes.admin
  const [marketing, procedures] = await Promise.all([
    req.payload.findGlobal({ slug: 'marketing', depth: 0, locale: 'ar', req }),
    req.payload.find({ collection: 'procedures', sort: '_order', limit: 100, depth: 0, select: { title: true, slug: true }, req }),
  ])
  const pages = [{ path: '/', label: 'الصفحة الرئيسية' }, ...procedures.docs.map((doc) => ({ path: `/procedures/${doc.slug}`, label: doc.title }))]
  const editHref = `${admin}/globals/marketing`
  const window = (from?: string | null, to?: string | null) =>
    [from && `من ${formatDay(from.slice(0, 10))}`, to && `لحد ${formatDay(to.slice(0, 10))}`].filter(Boolean).join(' ')

  return (
    <AdminPage {...props}>
      <Intro title="التسويق والحملات" help="أكواد التتبع وروابط الحملات والعروض. يُسجَّل مع كل حجز اسم الحملة التي جاء منها." />
      <EditScope>
        <div className="gz-grid">
          <Card
            title="أكواد التتبع"
            help="أدخل رقم التعريف (ID) فقط. بكسل ميتا يعمل على الموقع فور الحفظ، وباقي الأكواد تُحفظ ولم تُركَّب بعد."
            span={6}
          >
            <div className="gz-item-list">
              {PIXELS.map((pixel) => {
                const state = pixelState(marketing[pixel.path], pixel.live)
                return (
                  <div key={pixel.path} className="gz-item">
                    <div className="gz-grow">
                      <EditField
                        slug="marketing"
                        path={pixel.path}
                        label={pixel.label}
                        value={marketing[pixel.path]}
                        dir="ltr"
                        placeholder={pixel.example}
                        maxLength={60}
                      />
                    </div>
                    <Pill tone={state.tone}>{state.label}</Pill>
                  </div>
                )
              })}
            </div>
          </Card>

          <Card
            title="الأحداث اللي بتتبعت"
            help="الأحداث التي تُرسل إلى بكسل ميتا. الحجز يُرسل من الخادم أيضًا عند حفظ توكن CAPI. لا يُرسل اسم العملية ولا أي بيانات للمريض."
            span={6}
          >
            <EditMultiToggle slug="marketing" path="events" value={marketing.events} options={EVENTS} />
          </Card>

          <Card title="مولّد روابط الحملات" help="أنشئ روابط بمعاملات UTM، ويُسجَّل مصدر الرابط مع كل حجز." span={7}>
            <UtmBuilder siteUrl={getEnv().SITE_URL} pages={pages} />
          </Card>

          <Card
            title="العروض والنوافذ"
            span={5}
            action={
              <a className="gz-btn gz-btn--ghost gz-btn--sm" href={editHref}>
                عدّل
              </a>
            }
          >
            <Switchboard
              href={editHref}
              empty="مفيش عروض ولا نوافذ لسه"
              items={[
                ...(marketing.offers ?? []).map((offer) => ({
                  id: offer.id,
                  title: offer.title,
                  enabled: offer.enabled,
                  detail: window(offer.startsAt, offer.endsAt) || 'عرض',
                })),
                ...(marketing.popups ?? []).map((popup) => ({
                  id: popup.id,
                  title: popup.title,
                  enabled: popup.enabled,
                  detail: popup.trigger === 'delay' ? `نافذة بعد ${popup.delaySeconds ?? 40} ثانية` : 'نافذة',
                })),
              ]}
            />
            <div className="gz-toggle-row">
              <span>
                <Titled help="مقارنة أداء «احجز كشف» مع «اعرف أقرب موعد».">
                  <b>اختبار A/B لنص زر الحجز</b>
                </Titled>
              </span>
              <Pill tone="info">المرحلة 2</Pill>
            </div>
          </Card>
        </div>
      </EditScope>
    </AdminPage>
  )
}
