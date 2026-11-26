'use client'

import { useRef, useTransition } from 'react'

import type { BookingStatus } from '@/domain/booking'

import { changeBookingStatus } from '../actions/bookings'
import type { Tone } from '../ui/Status'

type Props = {
  bookingId: string
  month: string
  status: BookingStatus
  options: { value: BookingStatus; label: string; tone: Tone }[]
}

// Changing the status writes to Notion and, for confirm/move/cancel, sends the WhatsApp template.
export function BookingStatusSelect({ bookingId, month, status, options }: Props) {
  const form = useRef<HTMLFormElement>(null)
  const [pending, startTransition] = useTransition()
  const tone = options.find((option) => option.value === status)?.tone

  return (
    <form ref={form} action={(data) => startTransition(() => changeBookingStatus(data))}>
      <input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="month" value={month} />
      <input type="hidden" name="notify" value="on" />
      <select
        name="status"
        className="gz-status-select"
        data-tone={tone}
        defaultValue={status}
        disabled={pending}
        aria-label="حالة الحجز"
        onChange={() => form.current?.requestSubmit()}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </form>
  )
}
