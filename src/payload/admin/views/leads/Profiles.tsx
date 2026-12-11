import type { Attendance, Booking, OperationOutcome } from '@/domain/booking'
import type { BookingDraft } from '@/payload-types'

import { BRANCH_LABEL, formatDateTime, formatDay, SOURCE_LABEL, STATUS_LABEL, STATUS_TONE } from '../../labels'
import { Icon } from '../../shell/Icon'
import { Pill, Tag, type Tone } from '../../ui/Status'
import { type SourceFilter } from './filters'

const ATTENDANCE: Record<Attendance, { label: string; tone: Tone } | null> = {
  attended: { label: 'حضر', tone: 'ok' },
  noShow: { label: 'ماحضرش', tone: 'danger' },
  postponed: { label: 'اتأجل', tone: 'warn' },
  unknown: null,
}

const OUTCOME: Record<OperationOutcome, { label: string; tone: Tone } | null> = {
  done: { label: 'اتعملت', tone: 'ok' },
  preparing: { label: 'تحت التجهيز', tone: 'gold' },
  hesitant: { label: 'متردد', tone: 'warn' },
  cancelled: { label: 'اتلغت', tone: 'neutral' },
  unknown: null,
}

type DraftStatus = NonNullable<BookingDraft['status']>

export const DRAFT_STATUS: Record<DraftStatus, { label: string; tone: Tone }> = {
  open: { label: 'مستني رد', tone: 'warn' },
  contacted: { label: 'اتكلمنا', tone: 'info' },
  booked: { label: 'حجز', tone: 'ok' },
  dismissed: { label: 'مش مهتم', tone: 'neutral' },
}

export const WAITING_MINUTES = 60
const relative = new Intl.RelativeTimeFormat('ar-EG-u-nu-latn', { numeric: 'auto' })

export function ago(instant: string, now: number): string {
  const minutes = Math.round((Date.parse(instant) - now) / 60_000)
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relative.format(hours, 'hour')
  return relative.format(Math.round(hours / 24), 'day')
}

export function draftSource(draft: BookingDraft): string {
  return draft.utm?.source || 'الموقع'
}

export function whatsappLink(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  return `https://wa.me/${digits.startsWith('0') ? `2${digits}` : digits}`
}

export function profileHref(key: string, filter: SourceFilter | null): string {
  const params = new URLSearchParams({ lead: key })
  if (filter) params.set('source', filter.value)
  return `?${params.toString()}#profile`
}

export function BookingProfile({ booking }: { booking: Booking }) {
  const attendance = ATTENDANCE[booking.attendance]
  const outcome = OUTCOME[booking.outcome]
  return (
    <div className="gz-list">
      <div className="gz-list-row">
        <span className="gz-grow">
          <b>جه من {SOURCE_LABEL[booking.source]}</b>
          <small>{formatDateTime(booking.createdAt)}</small>
        </span>
        <Tag>المصدر</Tag>
      </div>
      <div className="gz-list-row">
        <span className="gz-grow">
          <b>
            {booking.mode === 'online' ? 'كشف أونلاين' : `كشف ${booking.branch ? BRANCH_LABEL[booking.branch] : ''}`}
            {booking.date && ` · ${formatDay(booking.date)}`}
          </b>
          <small>{booking.caseType ?? 'كشف'}</small>
        </span>
        <Pill tone={STATUS_TONE[booking.status]}>{STATUS_LABEL[booking.status]}</Pill>
      </div>
      {attendance && (
        <div className="gz-list-row">
          <span className="gz-grow">
            <b>الحضور</b>
            <small>من خانة «حضر الفحص؟»</small>
          </span>
          <Pill tone={attendance.tone}>{attendance.label}</Pill>
        </div>
      )}
      {outcome && (
        <div className="gz-list-row">
          <span className="gz-grow">
            <b>العملية</b>
            <small>من خانة «تمت العملية؟»</small>
          </span>
          <Pill tone={outcome.tone}>{outcome.label}</Pill>
        </div>
      )}
      {booking.notes && (
        <div className="gz-list-row">
          <span className="gz-grow">
            <b>ملاحظات</b>
            <small>{booking.notes}</small>
          </span>
        </div>
      )}
    </div>
  )
}

export function DraftProfile({ draft }: { draft: BookingDraft }) {
  const status = DRAFT_STATUS[draft.status ?? 'open']
  return (
    <div className="gz-list">
      <div className="gz-list-row">
        <span className="gz-grow">
          <b>بدأ الحجز من الموقع{draft.utm?.campaign && ` · حملة «${draft.utm.campaign}»`}</b>
          <small>
            {draftSource(draft)} · {formatDateTime(draft.createdAt)}
          </small>
        </span>
        <Tag>المصدر</Tag>
      </div>
      <div className="gz-list-row">
        <span className="gz-grow">
          <b>{[draft.procedure || 'كشف', draft.branch && BRANCH_LABEL[draft.branch]].filter(Boolean).join(' · ')}</b>
          <small className="gz-ltr">{draft.phone}</small>
        </span>
        <Pill tone={status.tone}>{status.label}</Pill>
      </div>
      {draft.contactedAt && (
        <div className="gz-list-row">
          <span className="gz-grow">
            <b>اتكلمنا معاه</b>
            <small>{formatDateTime(draft.contactedAt)}</small>
          </span>
          <Pill tone="info">تواصل</Pill>
        </div>
      )}
      <div className="gz-list-row">
        <span className="gz-grow">
          <b>كلّمه على واتساب</b>
          <small>يُرسل الرد من رقمك وليس من نور</small>
        </span>
        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={whatsappLink(draft.phone)} target="_blank" rel="noopener noreferrer">
          <Icon name="chat" />
          رد
        </a>
      </div>
    </div>
  )
}
