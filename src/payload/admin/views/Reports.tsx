import type { AdminViewServerProps } from 'payload'

import type { BranchId } from '@/domain/branch'
import { addDays, toCairoDate } from '@/lib/dates'

import { canAny } from '../../access/permissions'
import { attendanceRate, createdBetween, sourceShares } from '../data/metrics'
import { dataOf, loadMonthBookings } from '../data/notion'
import { BRANCH_LABEL } from '../labels'
import { Bars } from '../ui/Bars'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Empty, Pill } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

const PERIODS = [
  { days: 7, label: '7 أيام' },
  { days: 30, label: '30 يوم' },
] as const

const BRANCHES: BranchId[] = ['tanta', 'tagamoa', 'online']

export async function ReportsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!canAny(req.user, ['bookings', 'finance'])) return <Denied {...props} title="التقارير" />

  const admin = req.payload.config.routes.admin
  const today = toCairoDate(new Date())
  const period = PERIODS.find((item) => String(item.days) === props.searchParams?.days) ?? PERIODS[1]
  const from = addDays(today, -(period.days - 1))
  const loaded = await loadMonthBookings(req)
  const bookings = dataOf(loaded)
  const recent = bookings ? createdBetween(bookings, from, today) : null

  return (
    <AdminPage {...props}>
      <Intro
        title="التقارير"
        help="مصادر الحجوزات الفعلية. الأرقام من جدول الشهر في Notion، ويُرسل التقرير الأسبوعي على تليجرام."
        source={loaded.state === 'ok' ? 'من نوشن مباشرة' : 'مستني ربط نوشن'}
      />
      <nav className="gz-chips" aria-label="الفترة">
        {PERIODS.map((item) => (
          <a key={item.days} className="gz-chip" href={`?days=${item.days}`} aria-current={item.days === period.days || undefined}>
            {item.label}
          </a>
        ))}
      </nav>
      <div className="gz-grid">
        <Card title="مصادر الحجوزات" meta={recent ? `${recent.length} حجز في الفترة دي` : undefined} span={6}>
          <Bars rows={sourceShares(recent ?? [])} suffix="%" />
        </Card>
        <Card title="أداء الفروع" meta="الحجوزات ونسبة الحضور" span={6}>
          {!bookings ? (
            <Empty title="محتاج ربط نوشن">
              <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/integrations`}>
                اربط نوشن
              </a>
            </Empty>
          ) : (
            <div className="gz-list">
              {BRANCHES.map((branch) => {
                const own = bookings.filter((booking) => booking.branch === branch)
                const count = (recent ?? []).filter((booking) => booking.branch === branch).length
                const rate = attendanceRate(own, from, today)
                return (
                  <div key={branch} className="gz-list-row">
                    <span className="gz-grow">
                      <b>{BRANCH_LABEL[branch]}</b>
                    </span>
                    <span className="gz-num">{count} حجز</span>
                    <Pill tone={rate === null ? 'neutral' : rate >= 75 ? 'ok' : 'warn'}>{rate === null ? 'لسه' : `${rate}%`}</Pill>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
        <Card title="الريلز اللي بتجيب حجوزات" help="مرتبة حسب عدد الحجوزات لكل 1000 مشاهدة.">
          <Empty title="المشاهدات بتيجي من Instagram وTikTok وYouTube">
            الترتيب ده هيشتغل لما نربط حسابات السوشيال في المرحلة التانية. الحجوزات اللي جاية من ريل معيّن بتتسجل من دلوقتي برابط الحملة.
          </Empty>
        </Card>
      </div>
    </AdminPage>
  )
}
