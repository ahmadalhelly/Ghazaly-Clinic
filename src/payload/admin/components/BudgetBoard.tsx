'use client'

import { useState, type ReactNode } from 'react'

import { AD_CATEGORIES, type Money } from '@/domain/finance'

import { TrendChart, type TrendMetric } from '../charts/TrendChart'
import { adSpend, AD_CHANNELS, channelCosts, summarize, type ChannelCost, type ExpenseRow, type FundingRow } from '../data/budget'
import { addSources, type MonthStats } from '../data/performance'
import {
  againstTarget,
  baseMonth,
  change,
  chartMonths,
  monthLabel,
  periodLabel,
  selectedMonths,
  shortMonthLabel,
  type Period,
} from '../data/report-range'
import { EXPENSE_LABEL } from '../labels'
import { Bars } from '../ui/Bars'
import { Card } from '../ui/Card'
import { Kpi } from '../ui/Kpi'
import { Empty, Pill } from '../ui/Status'
import { PeriodBar } from './PeriodBar'

export type BookingCounts = Pick<MonthStats, 'month' | 'tally' | 'sources'>

type Props = {
  expenses: ExpenseRow[]
  funding: FundingRow[]
  bookings: BookingCounts[] | null
  window: string[]
  current: string
  initial: Period
  monthlyBudget: number | null
  aside: ReactNode
}

const CHANNEL_LABEL: Record<ChannelCost['key'], string> = { meta: 'فيسبوك وإنستجرام', tiktok: 'تيك توك' }

const AD_SOURCES = AD_CHANNELS.flatMap((channel) => channel.sources)

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

const egp = (value: number) => `${number.format(value)} ج.م`

function both({ egp: pounds, usd }: Money): string {
  if (!usd) return egp(pounds)
  return pounds ? `${egp(pounds)} + ${number.format(usd)} $` : `${number.format(usd)} $`
}

const dollars = (usd: number) => (usd ? `+ ${number.format(usd)} $` : undefined)

const ratio = (amount: number, count: number) => (count ? Math.round(amount / count) : null)

export function BudgetBoard({ expenses, funding, bookings, window, current, initial, monthlyBudget, aside }: Props) {
  const [period, setPeriod] = useState(initial)
  const byMonth = new Map((bookings ?? []).map((row) => [row.month, row]))

  const figures = (months: string[]) => {
    const summary = summarize(months, expenses, funding)
    const rows = months.flatMap((month) => byMonth.get(month) ?? [])
    const sources = bookings ? addSources(rows.map((row) => row.sources)) : null
    const adBookings = sources ? AD_SOURCES.reduce((sum, source) => sum + (sources[source] ?? 0), 0) : null
    const ads = adSpend(summary, AD_CATEGORIES)
    return { summary, sources, ads, adBookings, perBooking: adBookings ? Math.round(ads.egp / adBookings) : null }
  }

  const selected = selectedMonths(period, current)
  const { summary, sources, adBookings, perBooking } = figures(selected)
  const base = baseMonth(period, window)
  const before = base ? figures([base]) : null
  const channels = channelCosts(summary, sources)
  const budgetTarget = monthlyBudget ? monthlyBudget * selected.length : null
  const share = (value: number) => (summary.spent.egp ? Math.round((value / summary.spent.egp) * 100) : 0)

  const months = chartMonths(period, current)
  const monthly = months.map((month) => {
    const own = summarize([month], expenses, funding)
    const row = byMonth.get(month)
    const counts = row?.tally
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
  const highlight = period.kind === 'compare' ? [period.month, period.against] : period.kind === 'month' ? [period.month] : []
  const label = periodLabel(period, current)

  return (
    <>
      <PeriodBar period={period} current={current} months={window} onChange={setPeriod} />

      <div className="gz-kpis">
        <Kpi
          label="الميزانية المحوّلة"
          value={number.format(summary.funded.egp)}
          delta={base && before ? change(summary.funded.egp, before.summary.funded.egp, base) : undefined}
          note={dollars(summary.funded.usd)}
        />
        <Kpi
          label="المصروف"
          value={number.format(summary.spent.egp)}
          delta={base && before ? change(summary.spent.egp, before.summary.spent.egp, base, 'bad') : againstTarget(summary.spent.egp, budgetTarget)}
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
          value={perBooking === null ? null : number.format(perBooking)}
          delta={base && before ? change(perBooking, before.perBooking, base, 'bad') : undefined}
          note={adBookings === null ? 'جداول الحجوزات غير متاحة' : `${number.format(adBookings)} حجز من الإعلانات`}
        />
      </div>

      <div className="gz-grid">
        <Card title="الترند" help="اختار أي مؤشرين تقارنهم على نفس الرسم. أرقام المؤشر الأول يمين وأرقام التاني شمال." meta={`${label} · بالجنيه`}>
          <TrendChart
            months={months}
            labels={months.map((month) => ({ short: shortMonthLabel(month), long: monthLabel(month) }))}
            metrics={metrics}
            initial={['ads', 'bookings']}
            highlight={highlight}
          />
        </Card>

        <Card title="توزيع المصروفات" meta={`${label} · بالجنيه`} span={7}>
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
          {aside}
        </div>
      </div>
    </>
  )
}
