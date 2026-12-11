import type { Booking } from '@/domain/booking'

import { BRANCH_LABEL, SOURCE_LABEL, STATUS_LABEL, STATUS_TONE } from '../../labels'
import { Icon } from '../../shell/Icon'
import { Card } from '../../ui/Card'
import { Empty, Pill } from '../../ui/Status'
import { type Alert, middayOf } from './signals'

const UPCOMING_LIMIT = 5

const shortWeekday = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'short', timeZone: 'UTC' })

export function AlertsCard({ alerts }: { alerts: Alert[] }) {
  return (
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
  )
}

type UpcomingProps = { bookings: Booking[] | null; upcoming: Booking[]; note: string; admin: string; canBookings: boolean; integrationsHref: string }

export function UpcomingCard({ bookings, upcoming, note, admin, canBookings, integrationsHref }: UpcomingProps) {
  return (
    <Card
      title="المواعيد الجاية"
      meta={note}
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
  )
}
