import type { AdminViewServerProps, PayloadRequest } from 'payload'

import type { Booking } from '@/domain/booking'
import { addDays, toCairoDate } from '@/lib/dates'
import { logger } from '@/lib/logger'
import { getBookings } from '@/lib/notion/queries'

import { can } from '../../access/permissions'
import { loadBackupStatus } from '../backup-status'
import { BackupStatusCard } from '../components/BackupStatusCard'
import { BRANCH_LABEL, formatDay, STATUS_LABEL, STATUS_TONE } from '../labels'
import { NotionUnavailable, PageBody } from './AdminPage'

const UPCOMING_DAYS = 7

async function loadBookings(req: PayloadRequest): Promise<Booking[] | null> {
  try {
    const settings = await req.payload.findGlobal({ slug: 'booking-settings', req })
    return await getBookings(settings.bookingsDataSourceId)
  } catch (error) {
    logger.error('overview: notion query failed', { error: String(error) })
    return null
  }
}

async function countOpenDrafts(req: PayloadRequest): Promise<number> {
  const { totalDocs } = await req.payload.count({ collection: 'booking-drafts', where: { status: { equals: 'open' } }, req })
  return totalDocs
}

async function countExpiringConsents(req: PayloadRequest, today: string): Promise<number> {
  const settings = await req.payload.findGlobal({ slug: 'booking-settings', req })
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

function Stat({ value, label, href }: { value: number | string; label: string; href?: string }) {
  const body = (
    <>
      <strong>{value}</strong>
      <span className="gz-muted">{label}</span>
    </>
  )
  return href ? <a className="gz-card gz-stat" href={href}>{body}</a> : <div className="gz-card gz-stat">{body}</div>
}

export async function Overview(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  const admin = req.payload.config.routes.admin
  const today = toCairoDate(new Date())
  const canBookings = can(req.user, 'bookings')

  const [settings, bookings, openDrafts, expiringConsents, backups] = await Promise.all([
    req.payload.findGlobal({ slug: 'site-settings', depth: 0, req }),
    canBookings ? loadBookings(req) : Promise.resolve(null),
    can(req.user, 'patientData') ? countOpenDrafts(req) : Promise.resolve(null),
    can(req.user, 'content') ? countExpiringConsents(req, today) : Promise.resolve(null),
    can(req.user, 'backups') ? loadBackupStatus(req) : Promise.resolve(null),
  ])

  const horizon = addDays(today, UPCOMING_DAYS)
  const upcoming = (bookings ?? []).filter((booking) => booking.date && booking.date >= today && booking.date <= horizon && booking.status !== 'cancelled')
  const unconfirmed = (bookings ?? []).filter((booking) => booking.status === 'new').length
  const name = typeof req.user?.name === 'string' ? req.user.name : ''

  return (
    <PageBody title={name ? `أهلاً ${name}` : 'أهلاً'} lead={formatDay(today)}>
      <div className="gz-stats">
        {bookings && <Stat value={bookings.length} label="حجز الشهر ده" href={`${admin}/bookings?show=all`} />}
        {bookings && <Stat value={unconfirmed} label="مستني تأكيد" href={`${admin}/bookings`} />}
        {openDrafts !== null && <Stat value={openDrafts} label="حجز ماكملش" href={`${admin}/collections/booking-drafts`} />}
        {expiringConsents !== null && <Stat value={expiringConsents} label="موافقة صور قربت تخلص" href={`${admin}/collections/case-studies`} />}
      </div>

      {settings.maintenance?.enabled && (
        <a className="gz-notice" href={`${admin}/globals/site-settings`}>
          الموقع في وضع الصيانة دلوقتي، والزوار شايفين صفحة «راجعين قريب». اقفله من الإعدادات العامة.
        </a>
      )}

      {backups && <BackupStatusCard status={backups} href={`${admin}/backups`} />}

      {canBookings && bookings === null && <NotionUnavailable />}

      {bookings && (
        <section className="gz-card">
          <h2>الأسبوع الجاي</h2>
          {upcoming.length === 0 ? (
            <p className="gz-muted">مفيش حجوزات في الأيام الجاية.</p>
          ) : (
            <ul className="gz-list">
              {upcoming.map((booking) => (
                <li key={booking.notionPageId} className="gz-row">
                  <span>
                    <strong>{booking.name || 'بدون اسم'}</strong>
                    <span className="gz-muted">
                      {booking.date && ` · ${formatDay(booking.date)}`}
                      {booking.branch && ` · ${BRANCH_LABEL[booking.branch]}`}
                    </span>
                  </span>
                  <span className="gz-pill" data-tone={STATUS_TONE[booking.status]}>{STATUS_LABEL[booking.status]}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </PageBody>
  )
}
