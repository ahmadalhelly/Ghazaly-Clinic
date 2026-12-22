'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import type { Booking, BookingStatus, OperationOutcome } from '@/domain/booking'
import { toCairoDate } from '@/lib/dates'
import { updateBookingProgress } from '@/lib/notion/mutations'
import { getBooking } from '@/lib/notion/queries'

import { can } from '../../access/permissions'
import { MOVE_TARGETS, type MoveTarget } from '../data/lead-stages'
import { findMonth } from '../data/notion'
import { requirePermission } from '../session'

const input = z.object({
  draftId: z.coerce.number().int().positive(),
  status: z.enum(['open', 'contacted', 'booked', 'dismissed']),
})

export async function setDraftStatus(formData: FormData): Promise<void> {
  const { payload, user } = await requirePermission('patientData')
  const { draftId, status } = input.parse(Object.fromEntries(formData))
  await payload.update({
    collection: 'booking-drafts',
    id: draftId,
    data: { status, ...(status === 'contacted' && { contactedAt: new Date().toISOString() }) },
    overrideAccess: false,
    user,
  })
  revalidatePath('/admin/leads')
}

const moveInput = z.object({
  bookingId: z.string().uuid(),
  stage: z.enum(MOVE_TARGETS),
})

type Progress = { status?: BookingStatus; outcome?: Exclude<OperationOutcome, 'unknown'> }

function progressFor(stage: MoveTarget, booking: Booking): Progress {
  const reopen = booking.status === 'followUp' ? { status: 'confirmed' as const } : {}
  if (stage === 'decided') return { ...reopen, outcome: 'preparing' }
  if (stage === 'done') return { ...reopen, outcome: 'done' }
  if (stage === 'followup') return { status: 'followUp' }
  return { status: 'confirmed' }
}

export type MoveResult = { ok: true } | { ok: false; error: string }

export async function moveLead(bookingId: string, stage: MoveTarget): Promise<MoveResult> {
  const { payload, user } = await requirePermission('bookings')
  if (!can(user, 'patientData')) return { ok: false, error: 'مش مسموح لك تعدّل بيانات المرضى' }
  const parsed = moveInput.safeParse({ bookingId, stage })
  if (!parsed.success) return { ok: false, error: 'البيانات مش مظبوطة' }

  try {
    const month = await findMonth(payload)
    if (!month) return { ok: false, error: 'مش لاقي شيت حجوزات الشهر في نوشن' }
    const booking = await getBooking(parsed.data.bookingId, month.dataSourceId)
    if (!booking) return { ok: false, error: 'الحجز ده مش في شيت الشهر الحالي' }
    if (parsed.data.stage === 'consult' && booking.date && booking.date < toCairoDate(new Date())) {
      return { ok: false, error: 'ميعاد الكشف ده عدّى. غيّر الميعاد من صفحة الحجوزات الأول.' }
    }
    await updateBookingProgress(month.dataSourceId, booking.notionPageId, progressFor(parsed.data.stage, booking))
  } catch (error) {
    payload.logger.warn({ msg: 'lead move failed', error: String(error) })
    return { ok: false, error: 'نوشن ما ردش. جرّب تاني بعد شوية.' }
  }
  revalidatePath('/admin/leads')
  return { ok: true }
}
