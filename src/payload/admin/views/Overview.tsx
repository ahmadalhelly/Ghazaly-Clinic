import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'

import { loadVisitStats } from '@/features/visits/visit-stats'
import { addDays, toCairoDate } from '@/lib/dates'

import { can, isReportsOnly } from '../../access/permissions'
import { loadBackupStatus } from '../backup-status'
import { TeamNowCard } from '../components/TeamNowCard'
import { loadIntegrationStatus } from '../data/integrations'
import { attendanceRate, changeText, createdBetween, dailyCounts, sourceShares, weekOverWeek } from '../data/metrics'
import { dataOf, loadMonthBookings } from '../data/notion'
import { Icon, type IconName } from '../shell/Icon'
import { Bars } from '../ui/Bars'
import { FoldCard } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Kpi } from '../ui/Kpi'
import { PageBody } from './AdminPage'
import { AlertsCard, UpcomingCard } from './overview/OverviewCards'
import { type Alert, backupAlert, connectionAlerts, countDrafts, countExpiringConsents, greeting, headline } from './overview/signals'
import { CheerStrip, HonorBoard, MyEarnings } from './overview/TeamCheers'

const WINDOW_DAYS = 30
const SERIES_DAYS = 14

type Action = { href: string; label: string; icon: IconName; primary?: boolean }

export async function Overview(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  const user = req.user
  const admin = req.payload.config.routes.admin
  if (isReportsOnly(user)) redirect(`${admin}/${can(user, 'performance') ? 'reports' : 'budget'}`)
  const now = new Date()
  const today = toCairoDate(now)
  const windowStart = addDays(today, -(WINDOW_DAYS - 1))
  const canBookings = can(user, 'bookings')

  const [site, loaded, drafts, expiring, backups, status, visits] = await Promise.all([
    req.payload.findGlobal({ slug: 'site-settings', depth: 0, req }),
    canBookings ? loadMonthBookings(req) : null,
    can(user, 'patientData') ? countDrafts(req, windowStart) : null,
    can(user, 'content') ? countExpiringConsents(req, today) : null,
    can(user, 'backups') ? loadBackupStatus(req) : null,
    can(user, 'integrations') ? loadIntegrationStatus(req) : null,
    can(user, 'marketing') ? loadVisitStats(req.payload, SERIES_DAYS) : null,
  ])

  const bookings = loaded ? dataOf(loaded) : null
  const upcoming = (bookings ?? [])
    .filter((booking) => booking.date && booking.date >= today && booking.status !== 'cancelled')
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
  const waiting = (bookings ?? []).filter((booking) => booking.status === 'new').length
  const recent = bookings ? createdBetween(bookings, windowStart, today) : null
  const bookingWeek = bookings
    ? weekOverWeek(
        bookings.map((booking) => booking.createdAt),
        today,
      )
    : null
  const draftWeek = drafts ? weekOverWeek(drafts.created, today) : null
  const attendance = bookings ? attendanceRate(bookings, windowStart, today) : null
  const name = typeof user?.name === 'string' ? (user.name.split(' ')[0] ?? '') : ''
  const integrationsHref = `${admin}/integrations`

  const actions = [
    canBookings && { href: `${admin}/bookings?new=1`, label: 'حجز يدوي', icon: 'plus', primary: true },
    can(user, 'schedule') && { href: `${admin}/schedule?close=1`, label: 'اقفل يوم', icon: 'lock' },
    can(user, 'content') && { href: `${admin}/reels?tab=reels&pull=1`, label: 'انشر ريل', icon: 'play' },
    can(user, 'content') && { href: `${admin}/collections/site-sections/create`, label: 'قسم جديد', icon: 'layers' },
    can(user, 'content') && { href: `${admin}/collections/pages/create`, label: 'صفحة جديدة', icon: 'article' },
    can(user, 'patientData') && { href: `${admin}/leads`, label: 'رد على عميل', icon: 'chat' },
  ].filter((action): action is Action => Boolean(action))

  const alerts = [
    site.maintenance?.enabled && {
      tone: 'warn',
      title: 'الموقع في وضع الصيانة',
      body: 'الزوار شايفين صفحة «راجعين قريب». اقفله من الإعدادات العامة.',
      href: `${admin}/settings`,
    },
    ...connectionAlerts(status, loaded, integrationsHref),
    waiting > 0 && {
      tone: 'info',
      title: `${waiting} حجوزات جديدة مستنية تأكيد`,
      body: 'التأكيد بيبعت رسالة واتساب للمريض.',
      href: `${admin}/bookings?status=new`,
    },
    expiring && {
      tone: 'warn',
      title: `${expiring} موافقة نشر صور قربت تخلص`,
      body: 'الصور هتتشال من الموقع لوحدها لو الموافقة ماتجددتش.',
      href: `${admin}/content?tab=results`,
    },
    backups && backupAlert(backups, `${admin}/backups`),
  ].filter((alert): alert is Alert => Boolean(alert))

  const notionNote = loaded?.state === 'ok' ? 'من نوشن مباشرة' : 'مستني ربط نوشن'

  return (
    <PageBody>
      <Intro eyebrow={greeting(now, name)} title={bookings ? headline(upcoming, waiting) : 'كل حاجة في الموقع والعيادة من هنا'} source={notionNote} />

      <CheerStrip req={req} bookings={bookings} today={today} />

      {actions.length > 0 && (
        <div className="gz-actions">
          {actions.map((action) => (
            <a key={action.href} className={`gz-btn ${action.primary ? 'gz-btn--book' : 'gz-btn--ghost'}`} href={action.href}>
              <Icon name={action.icon} />
              {action.label}
            </a>
          ))}
        </div>
      )}

      {can(req.user, 'presence') && <TeamNowCard />}

      <div className="gz-kpis">
        <Kpi
          label="حجوزات الأسبوع"
          value={bookingWeek ? String(bookingWeek.current) : null}
          delta={bookingWeek ? changeText(bookingWeek.current, bookingWeek.previous) : undefined}
          note="محتاج ربط نوشن"
          series={
            bookings
              ? dailyCounts(
                  bookings.map((booking) => booking.createdAt),
                  today,
                  SERIES_DAYS,
                )
              : null
          }
          href={canBookings ? `${admin}/bookings` : undefined}
        />
        <Kpi
          label="عملاء محتملين"
          value={draftWeek ? String(draftWeek.current) : null}
          delta={draftWeek ? changeText(draftWeek.current, draftWeek.previous) : undefined}
          note="بدأوا الحجز وماكملوش"
          series={drafts ? dailyCounts(drafts.created, today, SERIES_DAYS) : null}
          href={drafts ? `${admin}/leads` : undefined}
        />
        <Kpi
          label="زوار الموقع"
          value={visits ? visits.visitors.toLocaleString('en-US') : null}
          note={visits ? `آخر ${SERIES_DAYS} يوم · ${visits.liveNow} دلوقتي` : 'محتاج صلاحية التسويق'}
          series={
            visits
              ? Array.from(
                  { length: SERIES_DAYS },
                  (_, index) => visits.daily.find((row) => row.day === addDays(today, index - SERIES_DAYS + 1))?.visitors ?? 0,
                )
              : null
          }
          href={visits ? `${admin}/stats` : undefined}
        />
        <Kpi label="تكلفة الحجز من الإعلانات" value={null} note="Meta Ads · المرحلة 2" href={integrationsHref} />
        <Kpi
          label="نسبة الحضور"
          value={attendance === null ? null : `${attendance}%`}
          note={bookings ? 'آخر 30 يوم · من خانة «حضر الفحص؟»' : 'محتاج ربط نوشن'}
        />
      </div>

      <div className="gz-grid">
        <MyEarnings req={req} bookings={bookings} today={today} />
        <HonorBoard req={req} bookings={bookings} today={today} />

        <AlertsCard alerts={alerts} />

        <UpcomingCard
          bookings={bookings}
          upcoming={upcoming}
          note={notionNote}
          admin={admin}
          canBookings={canBookings}
          integrationsHref={integrationsHref}
        />

        <FoldCard title="من الزيارة للحضور" meta="آخر 30 يومًا · كل الفروع" span={6}>
          <Bars
            rows={[
              { label: 'زيارات الموقع', value: null, display: '—' },
              { label: 'بدأوا الحجز', value: drafts && recent ? drafts.total + recent.length : null },
              { label: 'اختاروا فرع', value: drafts && recent ? drafts.withBranch + recent.length : null },
              { label: 'حجزوا', value: recent ? recent.length : null },
              { label: 'حضروا', value: recent ? recent.filter((booking) => booking.attendance === 'attended').length : null },
            ]}
          />
        </FoldCard>

        <FoldCard title="الحجوزات جاية منين" meta="آخر 30 يومًا" span={6}>
          <Bars rows={sourceShares(recent ?? [])} suffix="%" />
        </FoldCard>
      </div>
    </PageBody>
  )
}
