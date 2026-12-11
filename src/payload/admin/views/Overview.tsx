import { redirect } from 'next/navigation'
import type { AdminViewServerProps, PayloadRequest } from 'payload'

import type { Booking } from '@/domain/booking'
import { loadVisitStats } from '@/features/visits/visit-stats'
import { addDays, CLINIC_TIME_ZONE, toCairoDate } from '@/lib/dates'

import { can, isReportsOnly } from '../../access/permissions'
import { loadBackupStatus, type BackupStatus } from '../backup-status'
import { loadIntegrationStatus, type IntegrationStatus } from '../data/integrations'
import { attendanceRate, changeText, createdBetween, dailyCounts, sourceShares, weekOverWeek } from '../data/metrics'
import { dataOf, loadMonthBookings, type Loaded } from '../data/notion'
import { BRANCH_LABEL, formatDateTime, SOURCE_LABEL, STATUS_LABEL, STATUS_TONE } from '../labels'
import { Icon, type IconName } from '../shell/Icon'
import { Bars } from '../ui/Bars'
import { Card, FoldCard } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Kpi } from '../ui/Kpi'
import { Empty, Pill } from '../ui/Status'
import { PageBody } from './AdminPage'

const UPCOMING_LIMIT = 5
const WINDOW_DAYS = 30
const SERIES_DAYS = 14

type Alert = { tone: 'warn' | 'danger' | 'info'; title: string; body?: string; href?: string }
type Action = { href: string; label: string; icon: IconName; primary?: boolean }

const hourFormatter = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: CLINIC_TIME_ZONE })
const weekdayFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', timeZone: 'UTC' })
const shortWeekday = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'short', timeZone: 'UTC' })

const middayOf = (isoDate: string) => new Date(`${isoDate}T12:00:00Z`)

function greeting(now: Date, name: string): string {
  const part = Number(hourFormatter.format(now)) < 12 ? 'صباح الخير' : 'مساء الخير'
  return name ? `${part} يا ${name}` : part
}

function headline(upcoming: Booking[], waiting: number): string {
  const first = upcoming[0]
  const tail = waiting ? ` و${waiting} حجوزات مستنية تأكيد` : '، وكل الحجوزات متأكدة'
  if (!first?.date) return waiting ? `عندك ${waiting} حجوزات مستنية تأكيد` : 'مفيش مواعيد جاية لحد دلوقتي'
  const sameDay = upcoming.filter((booking) => booking.date === first.date)
  const where = first.branch ? ` في ${BRANCH_LABEL[first.branch]}` : ''
  return `عندك ${sameDay.length} مواعيد ${weekdayFormatter.format(middayOf(first.date))}${where}${tail}`
}

async function countDrafts(req: PayloadRequest, since: string): Promise<{ total: number; withBranch: number; created: string[] }> {
  const { docs } = await req.payload.find({
    collection: 'booking-drafts',
    where: { createdAt: { greater_than_equal: `${since}T00:00:00.000Z` } },
    select: { branch: true, createdAt: true },
    limit: 2000,
    depth: 0,
    pagination: false,
    req,
  })
  return { total: docs.length, withBranch: docs.filter((doc) => doc.branch).length, created: docs.map((doc) => doc.createdAt) }
}

async function countExpiringConsents(req: PayloadRequest, today: string): Promise<number> {
  const settings = await req.payload.findGlobal({ slug: 'booking-settings', depth: 0, req })
  const { totalDocs } = await req.payload.count({
    collection: 'case-studies',
    where: {
      'consent.status': { equals: 'granted' },
      'consent.expiresAt': { less_than_equal: addDays(today, settings.consent?.warnDaysBefore ?? 14) },
    },
    req,
  })
  return totalDocs
}

function backupAlert(status: BackupStatus, href: string): Alert | null {
  const { health, lastRun, lastFailure } = status
  if (lastRun?.status === 'failed') return { tone: 'danger', title: 'آخر نسخة احتياطية فشلت', body: lastFailure?.error ?? undefined, href }
  if (health.state === 'never') return { tone: 'warn', title: 'لسه مفيش نسخة احتياطية يومية اتسجلت', href }
  if (health.state === 'late') {
    const body = health.lastSuccessAt ? `آخر نسخة: ${formatDateTime(health.lastSuccessAt)}` : undefined
    return { tone: 'warn', title: 'فات أكتر من يوم من غير نسخة احتياطية', body, href }
  }
  return null
}

function connectionAlerts(status: IntegrationStatus | null, notion: Loaded<Booking[]> | null, href: string): Alert[] {
  const alerts: Alert[] = []
  if (notion?.state === 'disconnected' || status?.notion === 'off') {
    alerts.push({ tone: 'danger', title: 'نوشن مش متربط', body: 'الحجوزات والمواعيد والأسعار بتيجي منه. الصق الـ Token من صفحة التكاملات.', href })
  } else if (notion?.state === 'error') {
    alerts.push({ tone: 'danger', title: 'نوشن مش بيرد دلوقتي', body: 'جرّب كمان دقيقة، ولو اتكررت اختبر الربط من التكاملات.', href })
  }
  if (status?.n8n === 'off')
    alerts.push({ tone: 'warn', title: 'n8n مش متربط', body: 'رسايل واتساب وتليجرام مش هتتبعت لحد ما تحط رابط الـ Webhook.', href })
  if (status?.meta === 'warn') {
    alerts.push({
      tone: 'danger',
      title: 'Meta Conversions API محتاج توكن',
      body: 'البكسل شغال من المتصفح بس، فجزء من الحجوزات مش بيوصل للإعلانات.',
      href,
    })
  }
  return alerts
}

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
          series={visits ? Array.from({ length: SERIES_DAYS }, (_, index) => visits.daily.find((row) => row.day === addDays(today, index - SERIES_DAYS + 1))?.visitors ?? 0) : null}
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
        <Card title="محتاج انتباهك" span={5} id="alerts">
          <div className="gz-alerts">
            {alerts.length === 0 ? (
              <p className="gz-alert" data-tone="ok">
                <Icon name="check" />
                <span>
                  <b>كل حاجة تمام</b>
                  <small>لا توجد مهام معلّقة الآن.</small>
                </span>
              </p>
            ) : (
              alerts.map((alert) => (
                <a key={alert.title} className="gz-alert" data-tone={alert.tone} href={alert.href}>
                  <Icon name="alert" />
                  <span>
                    <b>{alert.title}</b>
                    {alert.body && <small>{alert.body}</small>}
                  </span>
                </a>
              ))
            )}
          </div>
        </Card>

        <Card
          title="المواعيد الجاية"
          meta={notionNote}
          span={7}
          action={
            canBookings && (
              <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/bookings`}>
                كل الحجوزات
              </a>
            )
          }
        >
          {!bookings ? (
            <Empty title="المواعيد بتظهر هنا أول ما نوشن يتربط">
              <a className="gz-btn gz-btn--ghost gz-btn--sm" href={integrationsHref}>
                اربط نوشن
              </a>
            </Empty>
          ) : upcoming.length === 0 ? (
            <Empty title="مفيش مواعيد جاية في شيت الشهر" />
          ) : (
            <div className="gz-list">
              {upcoming.slice(0, UPCOMING_LIMIT).map((booking) => (
                <div key={booking.notionPageId} className="gz-list-row">
                  {booking.date && (
                    <span className="gz-time-chip gz-num">
                      <b>{Number(booking.date.slice(8, 10))}</b>
                      <small>{shortWeekday.format(middayOf(booking.date))}</small>
                    </span>
                  )}
                  <span className="gz-grow">
                    <b>{[booking.name || 'بدون اسم', booking.caseType].filter(Boolean).join(' · ')}</b>
                    <small>{[booking.branch && BRANCH_LABEL[booking.branch], SOURCE_LABEL[booking.source]].filter(Boolean).join(' · ')}</small>
                  </span>
                  <Pill tone={STATUS_TONE[booking.status]}>{STATUS_LABEL[booking.status]}</Pill>
                </div>
              ))}
            </div>
          )}
        </Card>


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
