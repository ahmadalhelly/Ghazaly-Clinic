'use client'

import { Fragment, useState, type ReactNode } from 'react'

import { TrendChart, type TrendMetric } from '../charts/TrendChart'
import { sourceSharesFrom } from '../data/metrics'
import type { DuplicateSummary } from '../data/payroll-cases'
import { addSources, addTallies, byModerator, rates, UNASSIGNED, type MonthStats, type ReportCase, type Tally } from '../data/performance'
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
import { Bars } from '../ui/Bars'
import { Card } from '../ui/Card'
import { Kpi } from '../ui/Kpi'
import { formatDay } from '../labels'
import { Icon } from '../shell/Icon'
import { Empty, Pill } from '../ui/Status'
import { DuplicateCasesSummary } from './DuplicateCasesSummary'
import { PeriodBar } from './PeriodBar'

type Targets = { monthlyBookings: number | null; attendanceRate: number | null; monthlyOperations: number | null }

type Props = {
  stats: MonthStats[]
  duplicates: DuplicateSummary[]
  window: string[]
  current: string
  initial: Period
  targets: Targets
  aside: ReactNode
}

function ModeratorCases({ cases }: { cases: ReportCase[] }) {
  if (cases.length === 0) return <p className="gz-muted">مفيش عمليات في المدة دي.</p>
  return (
    <ol className="gz-case-list">
      {cases.map((item) => (
        <li key={`${item.id}-${item.carriedOver}`}>
          <span className="gz-grow">{item.patient}</span>
          {item.carriedOver && <Pill tone="info">فحصها في شهر قبله</Pill>}
          {item.date && <small className="gz-num">{formatDay(item.date)}</small>}
        </li>
      ))}
    </ol>
  )
}

const percentText = (value: number | null) => (value === null ? null : `${value}%`)
const count = (value: number) => value.toLocaleString('en-US')

export function PerformanceBoard({ stats, duplicates, window, current, initial, targets, aside }: Props) {
  const [period, setPeriod] = useState(initial)
  const [opened, setOpened] = useState<string | null>(null)
  const byMonth = new Map(stats.map((row) => [row.month, row]))
  const statsOf = (months: string[]) => months.flatMap((month) => byMonth.get(month) ?? [])

  const chosen = statsOf(selectedMonths(period, current))
  const counts = addTallies(chosen.map((row) => row.tally))
  const totals = { ...counts, ...rates(counts) }
  const base = baseMonth(period, window)
  const baseStats = base ? byMonth.get(base) : undefined
  const baseTotals = baseStats ? { ...baseStats.tally, ...rates(baseStats.tally) } : null

  const monthsWithData = Math.max(chosen.length, 1)
  const target = (monthly: number | null) => (monthly ? monthly * monthsWithData : null)
  const delta = (pick: (row: Tally & ReturnType<typeof rates>) => number | null, goal: number | null) =>
    base ? change(pick(totals), baseTotals ? pick(baseTotals) : null, base) : againstTarget(pick(totals), goal)

  const months = chartMonths(period, current)
  const monthly = months.map((month) => {
    const row = byMonth.get(month)
    return row ? { ...row.tally, ...rates(row.tally) } : null
  })
  const series = (pick: (row: NonNullable<(typeof monthly)[number]>) => number | null) => monthly.map((row) => (row ? pick(row) : null))
  const metrics: TrendMetric[] = [
    { key: 'bookings', label: 'الحجوزات', format: 'count', values: series((row) => row.bookings) },
    { key: 'confirmed', label: 'الحجوزات المؤكدة', format: 'count', values: series((row) => row.confirmed) },
    { key: 'attended', label: 'الحضور', format: 'count', values: series((row) => row.attended) },
    { key: 'attendanceRate', label: 'نسبة الحضور', format: 'percent', values: series((row) => row.attendanceRate) },
    { key: 'operations', label: 'العمليات', format: 'count', values: series((row) => row.operations) },
    { key: 'conversionRate', label: 'التحويل لعمليات', format: 'percent', values: series((row) => row.conversionRate) },
    { key: 'cancelled', label: 'الإلغاءات', format: 'count', values: series((row) => row.cancelled) },
  ]
  const highlight = period.kind === 'compare' ? [period.month, period.against] : period.kind === 'month' ? [period.month] : []
  const moderators = byModerator(chosen)
  const label = periodLabel(period, current)
  const shownMonths = new Set(period.kind === 'compare' ? [period.month, period.against] : selectedMonths(period, current))
  const shownDuplicates = duplicates.filter((row) => shownMonths.has(row.month))

  return (
    <>
      <PeriodBar period={period} current={current} months={window} onChange={setPeriod} />

      <div className="gz-kpis">
        <Kpi label="الحجوزات" value={count(totals.bookings)} delta={delta((row) => row.bookings, target(targets.monthlyBookings))} />
        <Kpi label="نسبة الحضور" value={percentText(totals.attendanceRate)} delta={delta((row) => row.attendanceRate, targets.attendanceRate)} />
        <Kpi label="العمليات" value={count(totals.operations)} delta={delta((row) => row.operations, target(targets.monthlyOperations))} />
        <Kpi
          label="التحويل لعمليات"
          value={percentText(totals.conversionRate)}
          delta={base ? delta((row) => row.conversionRate, null) : undefined}
          note="من الحالات اللي حضرت"
        />
      </div>

      <div className="gz-grid">
        <Card title="الترند" help="اختار أي مؤشرين تقارنهم على نفس الرسم. أرقام المؤشر الأول يمين وأرقام التاني شمال." meta={label}>
          <TrendChart
            months={months}
            labels={months.map((month) => ({ short: shortMonthLabel(month), long: monthLabel(month) }))}
            metrics={metrics}
            initial={['bookings', 'operations']}
            highlight={highlight}
          />
        </Card>

        <Card
          title="فريق المودريشن"
          help="كل صف = اللي بيتابع الحالة («Followed-up By» في نوشن، ولو بوت يبقى «Registered By»). حضروا = اللي جم الفحص أو عملوا عملية. نسبة الحضور = حضروا ÷ كل الحجوزات اللي فات ميعادها من غير الملغي والمؤجل. التحويل = العمليات ÷ حضروا. المريض المتكرر بنفس الاسم والتليفون بيتحسب مرة واحدة. «غير مسجّل» = حجوزات من غير اسم."
          meta={label}
          span={7}
        >
          {moderators.length ? (
            <div className="gz-table-wrap gz-table-wrap--scroll">
              <table className="gz-table gz-table--scroll gz-team-table">
                <thead>
                  <tr>
                    <th scope="col">الاسم</th>
                    <th scope="col">الحجوزات</th>
                    <th scope="col">حضروا</th>
                    <th scope="col">العمليات</th>
                    <th scope="col">نسبة الحضور</th>
                    <th scope="col">التحويل</th>
                  </tr>
                </thead>
                <tbody>
                  {moderators.map((row) => (
                    <Fragment key={row.name}>
                      <tr>
                        <th scope="row">
                          <button
                            type="button"
                            className="gz-case-toggle"
                            aria-expanded={opened === row.name}
                            onClick={() => setOpened(opened === row.name ? null : row.name)}
                          >
                            <Icon name={opened === row.name ? 'up' : 'down'} />
                            {row.name === UNASSIGNED ? <span className="gz-muted">{row.name}</span> : row.name}
                          </button>
                        </th>
                        <td className="gz-num">{count(row.bookings)}</td>
                        <td className="gz-num">{count(row.attended)}</td>
                        <td className="gz-num">{count(row.operations)}</td>
                        <td className="gz-num">{percentText(row.attendanceRate) ?? '—'}</td>
                        <td className="gz-num gz-team-rate">{percentText(row.conversionRate) ?? '—'}</td>
                      </tr>
                      {opened === row.name && (
                        <tr className="gz-case-row">
                          <td colSpan={6}>
                            <ModeratorCases cases={row.cases} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="لا توجد حجوزات في هذه المدة" />
          )}
        </Card>

        <div className="gz-span-5 gz-column">
          <Card title="مصادر الحجوزات" meta={`${count(totals.bookings)} حجز`}>
            <Bars rows={sourceSharesFrom(addSources(chosen.map((row) => row.sources)))} suffix="%" />
          </Card>
          <DuplicateCasesSummary duplicates={shownDuplicates} showMonth={shownMonths.size > 1} />
          {aside}
        </div>
      </div>
    </>
  )
}
