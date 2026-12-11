import type { AdminViewServerProps } from 'payload'

import { toCairoDate } from '@/lib/dates'

import { can } from '../../access/permissions'
import type { TrendMetric } from '../charts/TrendChart'
import { TrendChart } from '../charts/TrendChart'
import { sourceShares } from '../data/metrics'
import { dataOf, loadMonthsBookings } from '../data/notion'
import { byModerator, tally, UNASSIGNED } from '../data/performance'
import { monthsEnding, parseRange, rangeLabel, shortMonthLabel } from '../data/report-range'
import { Bars } from '../ui/Bars'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Kpi } from '../ui/Kpi'
import { Empty, Pill } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'
import { againstTarget, loadTargets, RangeNav, TargetsCard } from './report-parts'

const percentText = (value: number | null) => (value === null ? null : `${value}%`)

export async function ReportsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'performance')) return <Denied {...props} title="تقارير الأداء" />

  const admin = req.payload.config.routes.admin
  const range = parseRange(props.searchParams?.range)
  const months = monthsEnding(toCairoDate(new Date()).slice(0, 7), range)
  const [loaded, targets] = await Promise.all([loadMonthsBookings(req, months), loadTargets(req)])
  const sheets = dataOf(loaded)

  const intro = (
    <>
      <Intro
        title="تقارير الأداء"
        help="أداء فريق المودريشن من جداول الحجوزات الشهرية في نوشن: الحجوزات والحضور والتحويل لعمليات. زيارات الموقع لها صفحة منفصلة."
        source={loaded.state === 'ok' ? rangeLabel(months) : 'في انتظار ربط نوشن'}
      />
      <RangeNav active={range} />
    </>
  )

  if (!sheets) {
    return (
      <AdminPage {...props}>
        {intro}
        <Empty title={loaded.state === 'error' ? 'تعذّر الاتصال بنوشن' : 'لا تتوفر بيانات الحجوزات حاليًا'}>
          {can(req.user, 'integrations') && (
            <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/integrations`}>
              ربط نوشن
            </a>
          )}
        </Empty>
      </AdminPage>
    )
  }

  const bookings = sheets.flatMap((sheet) => sheet.bookings)
  const totals = tally(bookings)
  const monthly = months.map((month) => {
    const sheet = sheets.find((item) => item.month === month)
    return sheet ? tally(sheet.bookings) : null
  })
  const series = (pick: (row: ReturnType<typeof tally>) => number | null) => monthly.map((row) => (row ? pick(row) : null))
  const metrics: TrendMetric[] = [
    { key: 'bookings', label: 'الحجوزات', format: 'count', values: series((row) => row.bookings) },
    { key: 'confirmed', label: 'الحجوزات المؤكدة', format: 'count', values: series((row) => row.confirmed) },
    { key: 'attended', label: 'الحضور', format: 'count', values: series((row) => row.attended) },
    { key: 'attendanceRate', label: 'نسبة الحضور', format: 'percent', values: series((row) => row.attendanceRate) },
    { key: 'operations', label: 'العمليات', format: 'count', values: series((row) => row.operations) },
    { key: 'conversionRate', label: 'التحويل لعمليات', format: 'percent', values: series((row) => row.conversionRate) },
    { key: 'cancelled', label: 'الإلغاءات', format: 'count', values: series((row) => row.cancelled) },
  ]
  const moderators = byModerator(bookings)
  const monthsWithData = Math.max(sheets.length, 1)
  const target = (monthlyValue: number | null | undefined) => (monthlyValue ? monthlyValue * monthsWithData : null)

  return (
    <AdminPage {...props}>
      {intro}
      <div className="gz-kpis">
        <Kpi
          label="الحجوزات"
          value={totals.bookings.toLocaleString('en-US')}
          delta={againstTarget(totals.bookings, target(targets.monthlyBookings))}
        />
        <Kpi label="نسبة الحضور" value={percentText(totals.attendanceRate)} delta={againstTarget(totals.attendanceRate, targets.attendanceRate)} />
        <Kpi
          label="العمليات"
          value={totals.operations.toLocaleString('en-US')}
          delta={againstTarget(totals.operations, target(targets.monthlyOperations))}
        />
        <Kpi label="التحويل لعمليات" value={percentText(totals.conversionRate)} note="من الحالات اللي حضرت" />
      </div>

      <div className="gz-grid">
        <Card title="الترند" help="اختر أي عنصرين لمقارنة اتجاههما شهرًا بشهر. كل عنصر في رسم مستقل بمقياسه الخاص." meta={rangeLabel(months)}>
          {range === 1 ? (
            <Empty title="اختر 3 شهور أو أكثر لعرض الترند" />
          ) : (
            <TrendChart months={months.map(shortMonthLabel)} metrics={metrics} initial={['bookings', 'operations']} />
          )}
        </Card>

        <Card title="فريق المودريشن" help="حسب «Registered By» في جدول الحجوزات. التحويل = العمليات ÷ الحالات اللي حضرت." span={7}>
          {moderators.length ? (
            <div className="gz-table-wrap">
              <table className="gz-table">
                <thead>
                  <tr>
                    <th scope="col">الاسم</th>
                    <th scope="col">الحجوزات</th>
                    <th scope="col">الحضور</th>
                    <th scope="col">العمليات</th>
                    <th scope="col">التحويل</th>
                  </tr>
                </thead>
                <tbody>
                  {moderators.map((row) => (
                    <tr key={row.name}>
                      <th scope="row">{row.name === UNASSIGNED ? <span className="gz-muted">{row.name}</span> : row.name}</th>
                      <td className="gz-num">{row.bookings}</td>
                      <td className="gz-num">{percentText(row.attendanceRate) ?? '—'}</td>
                      <td className="gz-num">{row.operations}</td>
                      <td>
                        <Pill tone={row.conversionRate === null ? 'neutral' : 'gold'}>{percentText(row.conversionRate) ?? '—'}</Pill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="لا توجد حجوزات في هذه المدة" />
          )}
        </Card>

        <div className="gz-span-5 gz-column">
          <Card title="مصادر الحجوزات" meta={`${totals.bookings} حجز`}>
            <Bars rows={sourceShares(bookings)} suffix="%" />
          </Card>

          <TargetsCard
            req={req}
            targets={targets}
            fields={[
              { path: 'monthlyBookings', label: 'الحجوزات شهريًا', unit: '', max: 100000 },
              { path: 'attendanceRate', label: 'نسبة الحضور', unit: '%', max: 100 },
              { path: 'monthlyOperations', label: 'العمليات شهريًا', unit: '', max: 100000 },
            ]}
          />
        </div>
      </div>
    </AdminPage>
  )
}
