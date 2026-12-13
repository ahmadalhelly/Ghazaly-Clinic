'use client'

import { type ReactNode, useActionState } from 'react'

import type { Booking, BookingChoices } from '@/domain/booking'

import { editBooking, type BookingFormState } from '../actions/bookings'
import { Icon } from '../shell/Icon'
import { Amount, asOptions, Choice, Notes, type Option } from './booking-fields'

export type EditorOptions = {
  statuses: Option[]
  attendance: Option[]
  outcomes: Option[]
  followUps: Option[]
  sources: Option[]
  payments: Option[]
  modes: Option[]
}

type Props = {
  booking: Booking
  month: string
  choices: BookingChoices
  options: EditorOptions
  showPhone: boolean
  closeHref: string
  notionUrl: string | null
  children?: ReactNode
}

export function BookingEditor({ booking, month, choices, options, showPhone, closeHref, notionUrl, children }: Props) {
  const [state, action, pending] = useActionState<BookingFormState, FormData>(editBooking, null)

  return (
    <form className="gz-booking" action={action}>
      <input type="hidden" name="bookingId" value={booking.notionPageId} />
      <input type="hidden" name="month" value={month} />
      <div className="gz-fields">
        <label className="gz-field">
          <span>الاسم</span>
          <input name="name" required minLength={2} maxLength={80} defaultValue={booking.name} autoComplete="off" />
        </label>
        {showPhone && (
          <label className="gz-field">
            <span>الموبايل</span>
            <input name="phone" dir="ltr" inputMode="tel" pattern="\+?[0-9 ]{8,18}" defaultValue={booking.phone} autoComplete="off" />
          </label>
        )}
        <label className="gz-field">
          <span>تاريخ الفحص</span>
          <input name="date" type="date" dir="ltr" defaultValue={booking.date?.slice(0, 10) ?? ''} />
        </label>
        <Choice name="dayLabel" label="اليوم / الفرع" options={asOptions(choices.days)} defaultValue={booking.dayLabel} />
        <Choice name="mode" label="الفحص" options={options.modes} defaultValue={booking.mode} />
        <Choice name="status" label="حالة الحجز" options={options.statuses} defaultValue={booking.status} blank={null} />
        <Choice name="attendance" label="حضر الفحص؟" options={options.attendance} defaultValue={booking.attendance} blank={null} />
        <Choice name="outcome" label="تمت العملية؟" options={options.outcomes} defaultValue={booking.outcome} blank={null} />
        <Choice name="followUp" label="تمت المتابعة؟" options={options.followUps} defaultValue={booking.followUp} blank={null} />
        <Choice name="caseType" label="نوع الحالة" options={asOptions(choices.caseTypes)} defaultValue={booking.caseType} />
        <Choice name="procedure" label="الإجراء" options={asOptions(choices.procedures)} defaultValue={booking.procedure} />
        <Choice name="source" label="المنصة" options={options.sources} defaultValue={booking.source} blank={null} />
        <Choice name="country" label="الدولة" options={asOptions(choices.countries)} defaultValue={booking.country} />
        <Choice name="payment" label="طريقة الدفع" options={options.payments} defaultValue={booking.payment} blank={null} />
        <Amount defaultValue={booking.transferAmount} />
      </div>
      <Notes defaultValue={booking.notes} />
      {children}
      {state?.error && (
        <p className="gz-alert" data-tone="danger" role="alert">
          <Icon name="alert" />
          <span>
            <b>{state.error}</b>
          </span>
        </p>
      )}
      {state?.ok && (
        <p className="gz-alert" data-tone="ok" role="status">
          <Icon name="check" />
          <span>
            <b>تم الحفظ في Notion</b>
          </span>
        </p>
      )}
      <div className="gz-actions">
        <button type="submit" className="gz-btn gz-btn--book gz-btn--sm" disabled={pending}>
          {pending ? 'جارٍ الحفظ…' : 'حفظ في Notion'}
        </button>
        {notionUrl && (
          <a className="gz-btn gz-btn--ghost gz-btn--sm" href={notionUrl} target="_blank" rel="noopener noreferrer">
            <Icon name="link" />
            افتح في نوشن
          </a>
        )}
        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={closeHref}>
          قفل التفاصيل
        </a>
      </div>
    </form>
  )
}
