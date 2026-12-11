import type { AdminViewServerProps } from 'payload'

import { AD_CATEGORIES, type Money } from '@/domain/finance'
import { toCairoDate } from '@/lib/dates'
import { getExpenses, getFunding } from '@/lib/notion/queries'

import { can } from '../../access/permissions'
import { TrendChart, type TrendMetric } from '../charts/TrendChart'
import { adSpend, AD_CHANNELS, channelCosts, summarize, type ChannelCost } from '../data/budget'
import { dataOf, fromNotion, loadMonthsBookings } from '../data/notion'
import { tally } from '../data/performance'
import { monthsEnding, parseRange, rangeLabel, shortMonthLabel } from '../data/report-range'
import { EXPENSE_LABEL } from '../labels'
import { Bars } from '../ui/Bars'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Kpi } from '../ui/Kpi'
import { Empty, Pill } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'
import { againstTarget, loadTargets, RangeNav, TargetsCard } from './report-parts'

const CHANNEL_LABEL: Record<ChannelCost['key'], string> = { meta: 'فيسبوك وإنستجرام', tiktok: 'تيك توك' }

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

const egp = (value: number) => `${number.format(value)} ج.م`

function both({ egp: pounds, usd }: Money): string {
  if (!usd) return egp(pounds)
  return pounds ? `${egp(pounds)} + ${number.format(usd)} $` : `${number.format(usd)} $`
}

const dollars = (usd: number) => (usd ? `+ ${number.format(usd)} $` : undefined)

const ratio = (amount: number, count: number) => (count ? Math.round(amount / count) : null)

const AD_SOURCES = AD_CHANNELS.flatMap((channel) => channel.sources)

export async function BudgetView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'finance')) return <Denied {...props} title="التقارير المالية" />

  const admin = req.payload.config.routes.admin
  const range = parseRange(props.searchParams?.range)
  const months = monthsEnding(toCairoDate(new Date()).slice(0, 7), range)
  const [loaded, sheetsLoaded, targets] = await Promise.all([
    fromNotion('finance', async () => {
      const [expenses, funding] = await Promise.all([getExpenses(), getFunding()])
      return { expenses, funding }
    }),
    loadMonthsBookings(req, months),
    loadTargets(req),
  ])
  const finance = dataOf(loaded)
  const sheets = dataOf(sheetsLoaded)

  const intro = (
    <>
      <Intro
        title="التقارير المالية"
        help="من دفتر المصروفات والإيرادات في نوشن بالجنيه المصري، والمبالغ المدفوعة بالدولار تظهر بجانبها دون تحويل. الحجوزات من جداول الحجوزات الشهرية."
        source={finance ? rangeLabel(months) : loaded.state === 'error' ? 'تعذّر الاتصال بنوشن' : 'في انتظار ربط نوشن'}
      />
      <RangeNav active={range} />
    </>
  )

  if (!finance) {
    return (
      <AdminPage {...props}>
        {intro}
        <Empty title="لا تتوفر بيانات مالية حاليًا">
          {can(req.user, 'integrations') && (
            <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/integrations`}>
              ربط نوشن
            </a>
          )}
        </Empty>
      </AdminPage>
    )
  }

  const summary = summarize(months, finance.expenses, finance.funding)
  const bookings = sheets ? sheets.flatMap((sheet) => sheet.bookings) : null
  const channels = channelCosts(summary, bookings)
  const ads = adSpend(summary, AD_CATEGORIES)
  const adBookings = bookings?.filter((booking) => AD_SOURCES.includes(booking.source)).length ?? 0
  const budgetTarget = targets.monthlyBudget ? targets.monthlyBudget * months.length : null
  const share = (value: number) => (summary.spent.egp ? Math.round((value / summary.spent.egp) * 100) : 0)

  const monthly = months.map((month) => {
    const own = summarize([month], finance.expenses, finance.funding)
    const sheet = sheets?.find((item) => item.month === month)
    const counts = sheet ? tally(sheet.bookings) : null
    const spentOnAds = adSpend(own, AD_CATEGORIES).egp
    return {
      funded: own.funded.egp,
      spent: own.spent.egp,
      ads: spentOnAds,
      meta: adSpend(own, ['facebookAds', 'instagramAds']).egp,
      tiktok: adSpend(own, ['tiktokAds']).egp,
      team: adSpend(own, ['moderation', 'commission', 'bonus']).egp,
      bookings: counts?.bookings ?? null,
      operations: counts?.operations ?? null,
      perBooking: counts ? ratio(spentOnAds, counts.bookings) : null,
      perOperation: counts ? ratio(own.spent.egp, counts.operations) : null,
    }
  })
  const series = (key: keyof (typeof monthly)[number]) => monthly.map((row) => row[key])
  const metrics: TrendMetric[] = [
    { key: 'spent', label: 'إجمالي المصروف', format: 'egp', values: series('spent') },
    { key: 'funded', label: 'الميزانية المحوّلة', format: 'egp', values: series('funded') },
    { key: 'ads', label: 'مصروف الإعلانات', format: 'egp', values: series('ads') },
    { key: 'meta', label: 'إعلانات فيسبوك وإنستجرام', format: 'egp', values: series('meta') },
    { key: 'tiktok', label: 'إعلانات تيك توك', format: 'egp', values: series('tiktok') },
    { key: 'team', label: 'رواتب وعمولات الفريق', format: 'egp', values: series('team') },
    { key: 'bookings', label: 'الحجوزات', format: 'count', values: series('bookings') },
    { key: 'operations', label: 'العمليات', format: 'count', values: series('operations') },
    { key: 'perBooking', label: 'تكلفة الحجز من الإعلانات', format: 'egp', values: series('perBooking') },
    { key: 'perOperation', label: 'تكلفة العملية الواحدة', format: 'egp', values: series('perOperation') },
  ]

  return (
    <AdminPage {...props}>
      {intro}
      <div className="gz-kpis">
        <Kpi label="الميزانية المحوّلة" value={number.format(summary.funded.egp)} note={dollars(summary.funded.usd)} />
        <Kpi
          label="المصروف"
          value={number.format(summary.spent.egp)}
          delta={againstTarget(summary.spent.egp, budgetTarget)}
          note={dollars(summary.spent.usd)}
        />
        <Kpi
          label="المتبقي"
          value={number.format(summary.remaining.egp)}
          delta={summary.remaining.egp < 0 ? { text: 'تجاوز الميزانية', tone: 'down' } : undefined}
          note={dollars(summary.remaining.usd)}
        />
        <Kpi
          label="تكلفة الحجز من الإعلانات"
          value={bookings && adBookings ? number.format(Math.round(ads.egp / adBookings)) : null}
          note={bookings ? `${adBookings} حجز من الإعلانات` : 'جداول الحجوزات غير متاحة'}
        />
      </div>

      <div className="gz-grid">
        <Card
          title="الترند"
          help="اختر أي عنصرين لمقارنة اتجاههما شهرًا بشهر. كل عنصر في رسم مستقل بمقياسه الخاص."
          meta={`${rangeLabel(months)} · بالجنيه`}
        >
          {range === 1 ? (
            <Empty title="اختر 3 شهور أو أكثر لعرض الترند" />
          ) : (
            <TrendChart months={months.map(shortMonthLabel)} metrics={metrics} initial={['ads', 'bookings']} />
          )}
        </Card>

        <Card title="توزيع المصروفات" meta={`${rangeLabel(months)} · بالجنيه`} span={7}>
          {summary.categories.length ? (
            <Bars
              rows={summary.categories.map((row) => ({
                label: EXPENSE_LABEL[row.category],
                value: row.amount.egp,
                note: [row.amount.egp ? `${share(row.amount.egp)}%` : '', dollars(row.amount.usd)].filter(Boolean).join(' · '),
              }))}
            />
          ) : (
            <Empty title="لا توجد مصروفات مسجّلة في هذه المدة" />
          )}
        </Card>

        <div className="gz-span-5 gz-column">
          <Card title="تكلفة الحجز لكل منصة" help="مصروف إعلانات المنصة مقسومًا على الحجوزات المسجّلة منها في جداول الحجوزات للمدة نفسها.">
            <div className="gz-list">
              {channels.map((channel) => (
                <div key={channel.key} className="gz-list-row">
                  <span className="gz-grow">
                    <b>{CHANNEL_LABEL[channel.key]}</b>
                    <small>
                      {both(channel.spent)} · {channel.bookings === null ? 'جداول الحجوزات غير متاحة' : `${channel.bookings} حجز`}
                    </small>
                  </span>
                  <Pill tone={channel.costPerBooking === null ? 'neutral' : 'gold'}>
                    {channel.costPerBooking === null ? '—' : `${egp(channel.costPerBooking)} للحجز`}
                  </Pill>
                </div>
              ))}
            </div>
          </Card>

          <TargetsCard req={req} targets={targets} fields={[{ path: 'monthlyBudget', label: 'الميزانية الشهرية', unit: ' ج.م', max: 100000000 }]} />
        </div>
      </div>
    </AdminPage>
  )
}
