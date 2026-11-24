import type { AdminViewServerProps, PayloadRequest } from 'payload'

import type { Booking } from '@/domain/booking'
import { addDays, CLINIC_TIME_ZONE, toCairoDate } from '@/lib/dates'
import { logger } from '@/lib/logger'
import { getBookings } from '@/lib/notion/queries'

import { can } from '../../access/permissions'
import { loadBackupStatus, type BackupStatus } from '../backup-status'
import { Kpi } from '../components/Kpi'
import { BRANCH_LABEL, formatDateTime, STATUS_LABEL, STATUS_TONE } from '../labels'
import { Icon, type IconName } from '../shell/Icon'
import { PageBody } from './AdminPage'

const UPCOMING_DAYS = 7
const TREND_DAYS = 14

async function loadBookings(req: PayloadRequest): Promise<Booking[] | null> {
  try {
    const settings = await req.payload.findGlobal({
      slug: 'booking-settings',
      req,
    })
    return await getBookings(settings.bookingsDataSourceId)
  } catch (error) {
    logger.error('overview: notion query failed', { error: String(error) })
    return null
  }
}

async function countOpenDrafts(req: PayloadRequest): Promise<number> {
  const { totalDocs } = await req.payload.count({
    collection: 'booking-drafts',
    where: { status: { equals: 'open' } },
    req,
  })
  return totalDocs
}

async function countExpiringConsents(req: PayloadRequest, today: string): Promise<number> {
  const settings = await req.payload.findGlobal({
    slug: 'booking-settings',
    req,
  })
  const { totalDocs } = await req.payload.count({
    collection: 'case-studies',
    where: {
      'consent.status': { equals: 'granted' },
      'consent.expiresAt': {
        less_than_equal: addDays(today, settings.consent?.warnDaysBefore ?? 14),
      },
    },
    req,
  })
  return totalDocs
}

const hourFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: 'numeric',
  hourCycle: 'h23',
  timeZone: CLINIC_TIME_ZONE,
})
const chipFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  weekday: 'short',
  timeZone: 'UTC',
})

function greeting(now: Date) {
  return Number(hourFormatter.format(now)) < 12 ? 'صباح الخير' : 'مساء الخير'
}

function plural(count: number, one: string, many: string) {
  return count === 1 ? `حجز ${one}` : `${count} ${many}`
}

function headline(upcoming: number, unconfirmed: number) {
  if (upcoming === 0 && unconfirmed === 0) return 'مفيش حجوزات في الأسبوع الجاي لحد دلوقتي'
  const week = upcoming === 0 ? 'مفيش حجوزات الأسبوع الجاي' : `عندك ${plural(upcoming, 'واحد', 'حجوزات')} الأسبوع الجاي`
  if (unconfirmed === 0) return `${week}، وكلهم متأكدين`
  return `${week} و${unconfirmed} مستنيين تأكيد`
}

function dailyCreated(bookings: Booking[], today: string): number[] {
  const days = Array.from({ length: TREND_DAYS }, (_, index) => addDays(today, index - TREND_DAYS + 1))
  return days.map((day) => bookings.filter((booking) => booking.createdAt.slice(0, 10) === day).length)
}

type Action = {
  href: string
  label: string
  icon: IconName
  primary?: boolean
}
type Alert = {
  tone: 'warn' | 'danger' | 'info'
  title: string
  body?: string
  href?: string
}

function backupAlert(status: BackupStatus, href: string): Alert | null {
  const { health, lastRun, lastFailure } = status
  if (lastRun?.status === 'failed')
    return {
      tone: 'danger',
      title: 'آخر نسخة احتياطية فشلت',
      body: lastFailure?.error ?? undefined,
      href,
    }
  if (health.state === 'never') return { tone: 'warn', title: 'لسه مفيش نسخة احتياطية يومية اتسجلت', href }
  if (health.state === 'late') {
    return {
      tone: 'warn',
      title: 'فات أكتر من يوم من غير نسخة احتياطية',
      body: health.lastSuccessAt ? `آخر نسخة: ${formatDateTime(health.lastSuccessAt)}` : undefined,
      href,
    }
  }
  return null
}

export async function Overview(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  const admin = req.payload.config.routes.admin
  const now = new Date()
  const today = toCairoDate(now)
  const user = req.user
  const canBookings = can(user, 'bookings')

  const [settings, bookings, openDrafts, expiringConsents, backups] = await Promise.all([
    req.payload.findGlobal({ slug: 'site-settings', depth: 0, req }),
    canBookings ? loadBookings(req) : Promise.resolve(null),
    can(user, 'patientData') ? countOpenDrafts(req) : Promise.resolve(null),
    can(user, 'content') ? countExpiringConsents(req, today) : Promise.resolve(null),
    can(user, 'backups') ? loadBackupStatus(req) : Promise.resolve(null),
  ])

  const horizon = addDays(today, UPCOMING_DAYS)
  const upcoming = (bookings ?? [])
    .filter((booking) => booking.date && booking.date >= today && booking.date <= horizon && booking.status !== 'cancelled')
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
  const unconfirmed = (bookings ?? []).filter((booking) => booking.status === 'new').length
  const name = typeof user?.name === 'string' ? user.name.split(' ')[0] : ''

  const actions: Action[] = [
    canBookings && {
      href: `${admin}/bookings`,
      label: 'أكد الحجوزات',
      icon: 'check',
      primary: true,
    },
    can(user, 'schedule') && {
      href: `${admin}/schedule`,
      label: 'اقفل يوم',
      icon: 'lock',
    },
    can(user, 'content') && {
      href: `${admin}/collections/reels/create`,
      label: 'انشر ريل',
      icon: 'play',
    },
    openDrafts !== null && {
      href: `${admin}/collections/booking-drafts`,
      label: 'كلّم اللي ماكملش',
      icon: 'users',
    },
  ].filter((action): action is Action => Boolean(action))

  const alerts: Alert[] = [
    settings.maintenance?.enabled && {
      tone: 'warn',
      title: 'الموقع في وضع الصيانة',
      body: 'الزوار شايفين صفحة «راجعين قريب». اقفله من الإعدادات العامة.',
      href: `${admin}/globals/site-settings`,
    },
    canBookings &&
      bookings === null && {
        tone: 'danger',
        title: 'نوشن مش بيرد دلوقتي',
        body: 'أرقام الحجوزات بتيجي منه مباشرة، جرّب كمان دقيقة.',
      },
    backups && backupAlert(backups, `${admin}/backups`),
    expiringConsents && {
      tone: 'info',
      title: `${expiringConsents} موافقة صور قربت تخلص`,
      body: 'الصور دي هتختفي من الموقع لوحدها لو الموافقة ماتجددتش.',
      href: `${admin}/collections/case-studies`,
    },
  ].filter((alert): alert is Alert => Boolean(alert))

  return (
    <PageBody>
      <section className="gz-hello">
        <p className="gz-eyebrow">{name ? `${greeting(now)} يا ${name}` : greeting(now)}</p>
        <h1>{bookings ? headline(upcoming.length, unconfirmed) : 'كل حاجة في الموقع والعيادة من هنا'}</h1>
        {actions.length > 0 && (
          <div className="gz-quick">
            {actions.map((action) => (
              <a key={action.href} className={`gz-btn ${action.primary ? 'gz-btn--book' : 'gz-btn--ghost'}`} href={action.href}>
                <Icon name={action.icon} />
                {action.label}
              </a>
            ))}
          </div>
        )}
      </section>

      <div className="gz-kpis">
        {bookings && (
          <Kpi
            label="حجوزات الشهر"
            value={bookings.length}
            note={`آخر ${TREND_DAYS} يوم`}
            series={dailyCreated(bookings, today)}
            href={`${admin}/bookings?show=all`}
          />
        )}
        {bookings && (
          <Kpi
            label="مستني تأكيد"
            value={unconfirmed}
            note={unconfirmed ? 'محتاجين مكالمة' : 'مفيش حاجة متأخرة'}
            tone={unconfirmed ? 'warn' : 'ok'}
            href={`${admin}/bookings`}
          />
        )}
        {bookings && <Kpi label="الأسبوع الجاي" value={upcoming.length} note="حجز في الفروع" />}
        {openDrafts !== null && (
          <Kpi label="حجوزات ماكملتش" value={openDrafts} note="نور بيكلمهم تلقائي" href={`${admin}/collections/booking-drafts`} />
        )}
        {expiringConsents !== null && (
          <Kpi
            label="موافقات قربت تخلص"
            value={expiringConsents}
            tone={expiringConsents ? 'warn' : 'ok'}
            href={`${admin}/collections/case-studies`}
          />
        )}
      </div>

      <div className="gz-columns">
        {bookings && (
          <section className="gz-glass gz-card gz-card--wide">
            <header className="gz-card__head">
              <h2>الأسبوع الجاي</h2>
              <a className="gz-link" href={`${admin}/bookings`}>
                كل الحجوزات
              </a>
            </header>
            {upcoming.length === 0 ? (
              <p className="gz-muted">مفيش حجوزات في الأيام الجاية.</p>
            ) : (
              <ul className="gz-list">
                {upcoming.map((booking) => (
                  <li key={booking.notionPageId} className="gz-list__row">
                    {booking.date && (
                      <span className="gz-day-chip">
                        <small>{chipFormatter.format(new Date(`${booking.date}T12:00:00Z`))}</small>
                        <b className="gz-num">{Number(booking.date.slice(8, 10))}</b>
                      </span>
                    )}
                    <span className="gz-list__main">
                      <b>{booking.name || 'بدون اسم'}</b>
                      <small>{[booking.branch && BRANCH_LABEL[booking.branch], booking.caseType].filter(Boolean).join(' · ')}</small>
                    </span>
                    <span className="gz-pill" data-tone={STATUS_TONE[booking.status]}>
                      {STATUS_LABEL[booking.status]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="gz-glass gz-card">
          <header className="gz-card__head">
            <h2>محتاج انتباهك</h2>
          </header>
          {alerts.length === 0 ? (
            <p className="gz-alert" data-tone="ok">
              <Icon name="check" />
              <span>
                <b>كل حاجة تمام</b>
                <small>مفيش حاجة مستنياك دلوقتي.</small>
              </span>
            </p>
          ) : (
            <ul className="gz-list">
              {alerts.map((alert) => {
                const body = (
                  <>
                    <Icon name="alert" />
                    <span>
                      <b>{alert.title}</b>
                      {alert.body && <small>{alert.body}</small>}
                    </span>
                  </>
                )
                return (
                  <li key={alert.title}>
                    {alert.href ? (
                      <a className="gz-alert" data-tone={alert.tone} href={alert.href}>
                        {body}
                      </a>
                    ) : (
                      <p className="gz-alert" data-tone={alert.tone}>
                        {body}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </PageBody>
  )
}
