'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import type { Booking, BookingStatus } from '@/domain/booking'
import { fillTemplate } from '@/features/booking/message-template'
import { sendSiteEvent } from '@/features/booking/n8n-client'
import { updateBookingStatus } from '@/lib/notion/mutations'
import { getBooking, getSchedules } from '@/lib/notion/queries'

import { BRANCH_LABEL, formatDay } from '../labels'
import { requirePermission } from '../session'

const TEMPLATE_BY_STATUS: Partial<Record<BookingStatus, 'bookingConfirmed' | 'bookingRescheduled' | 'bookingCancelled'>> = {
  confirmed: 'bookingConfirmed',
  rescheduled: 'bookingRescheduled',
  cancelled: 'bookingCancelled',
}

const input = z.object({
  bookingId: z.string().uuid(),
  status: z.enum(['new', 'confirmed', 'rescheduled', 'followUp', 'cancelled']),
  notify: z.literal('on').optional(),
})

async function composeMessage(template: string, booking: Booking): Promise<string> {
  const schedules = await getSchedules()
  return fillTemplate(template, {
    'الاسم': booking.name,
    'اليوم': booking.date ? formatDay(booking.date) : '',
    'الساعة': schedules.find((schedule) => schedule.branch === booking.branch)?.hours ?? '',
    'الفرع': booking.branch ? BRANCH_LABEL[booking.branch] : '',
  })
}

export async function changeBookingStatus(formData: FormData): Promise<void> {
  const { payload } = await requirePermission('bookings')
  const { bookingId, status, notify } = input.parse(Object.fromEntries(formData))

  const settings = await payload.findGlobal({ slug: 'booking-settings', overrideAccess: true })
  const booking = await getBooking(bookingId, settings.bookingsDataSourceId)
  if (!booking) throw new Error('الحجز ده مش في شيت الشهر الحالي')

  await updateBookingStatus(settings.bookingsDataSourceId, bookingId, status)

  const templateKey = TEMPLATE_BY_STATUS[status]
  if (notify && templateKey && booking.phone) {
    const notifications = await payload.findGlobal({ slug: 'notifications', overrideAccess: true })
    const template = notifications.whatsapp?.[templateKey]
    if (template) {
      await sendSiteEvent(
        payload,
        {
          name: 'booking.statusChanged',
          bookingId,
          status,
          phone: booking.phone,
          patientName: booking.name,
          template: await composeMessage(template, booking),
        },
        `booking-${bookingId}-${status}-${booking.date ?? 'undated'}`,
      )
    }
  }

  revalidatePath('/admin/bookings')
}
