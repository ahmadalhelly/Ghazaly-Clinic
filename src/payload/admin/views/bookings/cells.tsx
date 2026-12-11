import type { ReactNode } from 'react'

import type { Booking, BookingStatus } from '@/domain/booking'

import { type BookingColumn } from '../../booking-columns'
import { BookingStatusSelect } from '../../components/BookingStatusSelect'
import { ATTENDANCE_LABEL, BRANCH_LABEL, FOLLOW_UP_LABEL, formatDateTime, formatDay, OUTCOME_LABEL, PAYMENT_LABEL, SOURCE_LABEL } from '../../labels'
import { Avatar, Tag, type Tone } from '../../ui/Status'

const money = new Intl.NumberFormat('ar-EG-u-nu-latn', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 })

function maskPhone(phone: string): string {
  return phone.length > 4 ? `${phone.slice(0, 3)}•••${phone.slice(-3)}` : '•••'
}

type StatusOption = { value: BookingStatus; label: string; tone: Tone }

type CellContext = { canSeePhones: boolean; month: string; statusOptions: StatusOption[]; linkTo: (bookingId: string) => string }

export function bookingCells({
  canSeePhones,
  month,
  statusOptions,
  linkTo,
}: CellContext): Record<BookingColumn, { className?: string; render: (booking: Booking) => ReactNode }> {
  return {
    date: { className: 'gz-num', render: (booking) => (booking.date ? formatDay(booking.date) : null) },
    patient: {
      render: (booking) => (
        <div className="gz-who">
          <Avatar name={booking.name} />
          <div>
            <a className="gz-who__link" href={`${linkTo(booking.notionPageId)}#booking`}>
              <b>
                <bdi>{booking.name || 'بدون اسم'}</bdi>
              </b>
            </a>
            <small className="gz-ltr">{canSeePhones ? booking.phone : maskPhone(booking.phone)}</small>
          </div>
        </div>
      ),
    },
    day: { render: (booking) => booking.dayLabel ?? (booking.branch ? BRANCH_LABEL[booking.branch] : null) },
    mode: { render: (booking) => (booking.mode === 'online' ? 'أونلاين' : booking.mode === 'clinic' ? 'في العيادة' : null) },
    caseType: { render: (booking) => booking.caseType },
    procedure: { render: (booking) => booking.procedure },
    source: { render: (booking) => (booking.source === 'unknown' ? null : <Tag>{SOURCE_LABEL[booking.source]}</Tag>) },
    country: { render: (booking) => booking.country },
    status: {
      render: (booking) => <BookingStatusSelect bookingId={booking.notionPageId} month={month} status={booking.status} options={statusOptions} />,
    },
    attendance: { render: (booking) => ATTENDANCE_LABEL[booking.attendance] || null },
    outcome: { render: (booking) => OUTCOME_LABEL[booking.outcome] || null },
    followUp: { render: (booking) => FOLLOW_UP_LABEL[booking.followUp] || null },
    payment: { render: (booking) => PAYMENT_LABEL[booking.payment] || null },
    amount: { className: 'gz-num', render: (booking) => (booking.transferAmount === null ? null : money.format(booking.transferAmount)) },
    notes: { className: 'gz-cell-notes', render: (booking) => booking.notes || null },
    registeredBy: { render: (booking) => booking.registeredBy },
    followedBy: { render: (booking) => booking.lastEditedBy },
    createdAt: { className: 'gz-num', render: (booking) => formatDateTime(booking.createdAt) },
  }
}
