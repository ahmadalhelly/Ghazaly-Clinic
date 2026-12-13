import type { AdminViewServerProps } from 'payload'

import { CHANNEL_LABEL, DEVICE_LABEL } from '@/domain/visit'
import { loadVisitStats } from '@/features/visits/visit-stats'
import { addDays, toCairoDate } from '@/lib/dates'

import { can } from '../../access/permissions'
import { formatDay } from '../labels'
import { Bars } from '../ui/Bars'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Kpi } from '../ui/Kpi'
import { Empty } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

const PERIODS = [
  { days: 7, label: '7 أيام' },
  { days: 30, label: '30 يوم' },
  { days: 90, label: '90 يوم' },
] as const

const percent = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : null)

function pageLabel(path: string): string {
  if (path === '/') return 'الرئيسية'
  try {
    return decodeURIComponent(path)
  } catch {
    return path
  }
}

export async function StatsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'marketing')) return <Denied {...props} title="زيارات الموقع" />

  const period = PERIODS.find((item) => String(item.days) === props.searchParams?.days) ?? PERIODS[1]
  const stats = await loadVisitStats(req.payload, period.days)
  const names = stats.specialties.length
    ? await req.payload.find({
        collection: 'procedure-categories',
        where: { id: { in: stats.specialties.map((row) => row.id) } },
        pagination: false,
        depth: 0,
        select: { name: true },
        req,
      })
    : null
  const nameOf = new Map(names?.docs.map((doc) => [doc.id, doc.name]))

  const today = toCairoDate(new Date())
  const byDay = new Map(stats.daily.map((row) => [row.day, row.visitors]))
  const days = Array.from({ length: period.days }, (_, index) => addDays(today, index - period.days + 1))
  const series = days.map((day) => byDay.get(day) ?? 0)
  const empty = stats.views === 0 && stats.bookings === 0

  return (
    <AdminPage {...props}>
      <Intro
        title="زيارات الموقع"
        help="عدّاد الموقع نفسه من غير كوكيز ولا تخزين أي بيانات للزائر. الزائر بيتعد مرة في اليوم، واللي فاعل «Do Not Track» أو داخل بحساب اللوحة ما بيتحسبش."
        source={`${stats.liveNow} على الموقع دلوقتي`}
      />
      <nav className="gz-chips" aria-label="الفترة">
        {PERIODS.map((item) => (
          <a key={item.days} className="gz-chip" href={`?days=${item.days}`} aria-current={item.days === period.days || undefined}>
            {item.label}
          </a>
        ))}
      </nav>
      <div className="gz-kpis">
        <Kpi label="زوار" value={stats.visitors.toLocaleString('en-US')} note={`آخر ${period.label}`} series={series} />
        <Kpi label="مشاهدات الصفحات" value={stats.views.toLocaleString('en-US')} />
        <Kpi label="فتحوا الحجز" value={stats.bookingOpens.toLocaleString('en-US')} note={percent(stats.bookingOpens, stats.visitors) ?? undefined} />
        <Kpi
          label="حجزوا من الموقع"
          value={stats.bookings.toLocaleString('en-US')}
          note={percent(stats.bookings, stats.visitors) ? `${percent(stats.bookings, stats.visitors)} من الزوار` : undefined}
        />
      </div>
      {empty ? (
        <Card>
          <Empty title="لسه مفيش زيارات في الفترة دي" />
        </Card>
      ) : (
        <div className="gz-grid">
          <Card
            title="جايين منين"
            help="أول دخول للزائر في اليوم. الحجز بيتنسب لآخر مصدر مش مباشر جه منه في نفس اليوم."
            meta="زوار · حجوزات"
            span={6}
          >
            <Bars
              rows={stats.channels.map((row) => ({
                label: CHANNEL_LABEL[row.channel],
                value: row.visitors,
                note: row.bookings ? `${row.bookings} حجز` : undefined,
              }))}
            />
          </Card>
          <Card title="التخصصات الأكتر مشاهدة" help="عدد مرات فتح «تفاصيل العمليات» لكل تخصص." span={6}>
            {stats.specialties.length === 0 ? (
              <Empty title="لسه محدش فتح تفاصيل تخصص" />
            ) : (
              <Bars
                rows={stats.specialties.map((row) => ({
                  label: nameOf.get(row.id) ?? `#${row.id}`,
                  value: row.views,
                  note: `${row.visitors} زائر`,
                }))}
              />
            )}
          </Card>
          <Card title="الصفحات" span={6}>
            <Bars rows={stats.pages.map((row) => ({ label: pageLabel(row.path), value: row.views }))} />
          </Card>
          <Card title="الأجهزة" span={6}>
            <Bars rows={stats.devices.map((row) => ({ label: DEVICE_LABEL[row.device], value: row.visitors }))} />
          </Card>
          <Card title="الزوار يوم بيوم" meta={`${formatDay(days.at(-14) ?? today)} إلى ${formatDay(today)}`}>
            <Bars rows={days.slice(-14).map((day) => ({ label: formatDay(day), value: byDay.get(day) ?? 0 }))} />
          </Card>
        </div>
      )}
    </AdminPage>
  )
}
