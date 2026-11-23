import type { AdminViewServerProps } from 'payload'

import type { Booking, BookingStatus } from '@/domain/booking'
import { toCairoDate } from '@/lib/dates'
import { logger } from '@/lib/logger'
import { getBookings } from '@/lib/notion/queries'

import { can } from '../../access/permissions'
import { changeBookingStatus } from '../actions/bookings'
import { BRANCH_LABEL, formatDay, SOURCE_LABEL, STATUS_LABEL, STATUS_TONE } from '../labels'
import { AdminPage, NotionUnavailable } from './AdminPage'

const STATUSES = Object.keys(STATUS_LABEL) as BookingStatus[]

async function loadBookings(dataSourceId: string): Promise<Booking[] | null> {
  try {
    return await getBookings(dataSourceId)
  } catch (error) {
    logger.error('bookings: notion query failed', { error: String(error) })
    return null
  }
}

function maskPhone(phone: string): string {
  return phone.length > 4 ? `••••${phone.slice(-4)}` : '••••'
}

export async function BookingsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'bookings')) return <AdminPage {...props} title="الحجوزات"><p className="gz-notice">الصفحة دي محتاجة صلاحية الحجوزات.</p></AdminPage>

  const showAll = props.searchParams?.show === 'all'
  const canSeePhones = can(req.user, 'patientData')
  const settings = await req.payload.findGlobal({ slug: 'booking-settings', req })
  const bookings = await loadBookings(settings.bookingsDataSourceId)
  const today = toCairoDate(new Date())
  const visible = (bookings ?? []).filter((booking) => showAll || !booking.date || booking.date >= today)

  return (
    <AdminPage
      {...props}
      title="الحجوزات"
      lead="من شيت الشهر في نوشن. أي تعديل هنا بيتكتب في نوشن على طول ونور بتشوفه."
      actions={
        <a className="gz-button" data-variant="ghost" href={showAll ? '?' : '?show=all'}>
          {showAll ? 'الجاية بس' : 'كل الشهر'}
        </a>
      }
    >
      {bookings === null ? (
        <NotionUnavailable />
      ) : (
        <section className="gz-card">
          <h2>{visible.length} حجز</h2>
          <ul className="gz-list">
            {visible.map((booking) => (
              <li key={booking.notionPageId} className="gz-row">
                <div>
                  <strong>{booking.name || 'بدون اسم'}</strong>
                  <div className="gz-muted">
                    {booking.date ? formatDay(booking.date) : 'من غير ميعاد'}
                    {booking.branch && ` · ${BRANCH_LABEL[booking.branch]}`}
                    {` · ${SOURCE_LABEL[booking.source]}`}
                  </div>
                  <span className="gz-ltr gz-muted">{canSeePhones ? booking.phone : maskPhone(booking.phone)}</span>
                </div>
                <form action={changeBookingStatus} className="gz-form">
                  <input type="hidden" name="bookingId" value={booking.notionPageId} />
                  <span className="gz-pill" data-tone={STATUS_TONE[booking.status]}>{STATUS_LABEL[booking.status]}</span>
                  <select name="status" defaultValue={booking.status} aria-label="حالة الحجز">
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>{STATUS_LABEL[status]}</option>
                    ))}
                  </select>
                  <label className="gz-check">
                    <input type="checkbox" name="notify" defaultChecked />
                    ابعت واتساب
                  </label>
                  <button className="gz-button" type="submit">حفظ</button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </AdminPage>
  )
}
