'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import type { Booking, BookingStatus } from '@/domain/booking'
import { fillTemplate } from '@/features/booking/message-template'
import { sendSiteEvent } from '@/features/booking/n8n-client'
import { createBooking, updateBookingStatus } from '@/lib/notion/mutations'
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

async function composeMessage(template: string, booking: Pick<Booking, 'name' | 'date' | 'branch'>): Promise<string> {
  const schedules = await getSchedules()
  return fillTemplate(template, {
    الاسم: booking.name,
    اليوم: booking.date ? formatDay(booking.date) : '',
    الساعة: schedules.find((schedule) => schedule.branch === booking.branch)?.hours ?? '',
    الفرع: booking.branch ? BRANCH_LABEL[booking.branch] : '',
  })
}

export async function changeBookingStatus(formData: FormData): Promise<void> {
  const { payload } = await requirePermission('bookings')
  const { bookingId, status, notify } = input.parse(Object.fromEntries(formData))

  const settings = await payload.findGlobal({ slug: 'booking-settings', overrideAccess: true })
  const dataSourceId = settings.bookingsDataSourceId
  if (!dataSourceId) throw new Error('حط رابط جدول الحجوزات في التكاملات الأول')
  const booking = await getBooking(bookingId, dataSourceId)
  if (!booking) throw new Error('الحجز ده مش في شيت الشهر الحالي')

  await updateBookingStatus(dataSourceId, bookingId, status)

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

const manualInput = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ]{8,18}$/),
  branch: z.enum(['tanta', 'tagamoa', 'online']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  source: z.enum(['callCenter', 'facebook', 'instagram', 'tiktok', 'whatsapp', 'messenger', 'website']),
  procedure: z.string().trim().max(120),
  notify: z.literal('on').optional(),
})

export type ManualBookingState = { ok: boolean; error?: string } | null

export async function createManualBooking(_previous: ManualBookingState, formData: FormData): Promise<ManualBookingState> {
  const { payload } = await requirePermission('bookings')
  const parsed = manualInput.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'راجع الاسم ورقم الموبايل والميعاد' }

  const { notify, procedure, ...booking } = parsed.data
  const settings = await payload.findGlobal({ slug: 'booking-settings', overrideAccess: true })
  if (!settings.bookingsDataSourceId) return { ok: false, error: 'حدد جدول حجوزات الشهر في إعدادات الحجز الأول' }

  const status = notify ? 'confirmed' : 'new'
  const bookingId = await createBooking(settings.bookingsDataSourceId, {
    ...booking,
    phone: booking.phone.replace(/\s+/g, ''),
    status,
    notes: procedure ? `العملية: ${procedure} · اتسجل من اللوحة` : 'اتسجل من اللوحة',
  })

  if (notify) {
    const notifications = await payload.findGlobal({ slug: 'notifications', overrideAccess: true })
    const template = notifications.whatsapp?.bookingConfirmed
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
        `booking-${bookingId}-${status}-${booking.date}`,
      )
    }
  }

  revalidatePath('/admin/bookings')
  return { ok: true }
}
