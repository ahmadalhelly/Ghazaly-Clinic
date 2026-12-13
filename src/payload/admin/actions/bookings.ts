'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import type { Payload } from 'payload'
import { z } from 'zod'

import type { BranchId } from '@/domain/branch'
import { caseOwner, type Booking, type BookingChoices, type BookingFields, type BookingStatus } from '@/domain/booking'
import { fillTemplate } from '@/features/booking/message-template'
import { sendSiteEvent } from '@/features/booking/n8n-client'
import { isClosed, toCairoDate, weekdayOf } from '@/lib/dates'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { notionRefusal } from '@/lib/notion/client'
import { dayLabelFor } from '@/lib/notion/mappers'
import { createBooking, updateBooking, updateBookingStatus } from '@/lib/notion/mutations'
import { notionPersonFor } from '@/lib/notion/people'
import { getBooking, getBookingChoices, getClosures, getSchedules } from '@/lib/notion/queries'

import { can } from '../../access/permissions'
import { BOOKING_COLUMNS_COOKIE, parseBookingColumns } from '../booking-columns'
import { findPatient, type PatientMatch } from '../data/cases'
import { dataOf, findMonth, loadMonthsBookings } from '../data/notion'
import { monthLabel, monthsEnding } from '../data/report-range'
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
  month: z.string().max(16).optional(),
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
  const { bookingId, status, month: monthKey, notify } = input.parse(Object.fromEntries(formData))

  const month = await findMonth(payload, monthKey)
  if (!month) throw new Error('مش لاقي شيت حجوزات الشهر في نوشن')
  const dataSourceId = month.dataSourceId
  const booking = await getBooking(bookingId, dataSourceId)
  if (!booking) throw new Error('الحجز ده مش في شيت الشهر ده')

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

const blankToNull = (value: string) => value || null
const choice = z.string().trim().max(120).transform(blankToNull)
const PHONE = /^\+?[0-9 ]{8,18}$/

const fieldsInput = z.object({
  name: z.string().trim().min(2).max(80),
  caseType: choice,
  procedure: choice,
  country: choice,
  source: z.enum(['callCenter', 'facebook', 'instagram', 'tiktok', 'whatsapp', 'messenger', 'website', 'unknown']),
  payment: z.enum(['awaitingTransfer', 'cash', 'instapay', 'vodafoneCash', 'unknown']),
  transferAmount: z.union([z.literal(''), z.coerce.number().min(0).max(10_000_000)]).transform((value) => (value === '' ? null : value)),
  notes: z.string().trim().max(2000),
})

const manualInput = fieldsInput.extend({
  phone: z.string().trim().regex(PHONE),
  branch: z.enum(['tanta', 'tagamoa', 'online']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notify: z.literal('on').optional(),
})

const editInput = fieldsInput.extend({
  bookingId: z.string().uuid(),
  month: z.string().max(16).optional(),
  phone: z.union([z.literal(''), z.string().trim().regex(PHONE)]).optional(),
  mode: z.enum(['clinic', 'online', '']).transform((value) => value || null),
  date: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).transform(blankToNull),
  dayLabel: choice,
  status: z.enum(['new', 'confirmed', 'rescheduled', 'followUp', 'cancelled']),
  attendance: z.enum(['attended', 'noShow', 'postponed', 'unknown']),
  outcome: z.enum(['done', 'preparing', 'hesitant', 'cancelled', 'unknown']),
  followUp: z.enum(['done', 'inProgress', 'no', 'other', 'unknown']),
})

// Choices must already exist in the sheet, so a typo from the panel never adds a new option to Notion.
function outsideChoices(choices: BookingChoices, fields: Partial<Pick<BookingFields, 'dayLabel' | 'country' | 'caseType' | 'procedure'>>): boolean {
  const known = (value: string | null | undefined, list: string[]) => !value || list.includes(value)
  return !(
    known(fields.dayLabel, choices.days) &&
    known(fields.country, choices.countries) &&
    known(fields.caseType, choices.caseTypes) &&
    known(fields.procedure, choices.procedures)
  )
}

async function isOpenDay(branch: BranchId, date: string): Promise<boolean> {
  if (date < toCairoDate(new Date())) return false
  const [schedules, closures] = await Promise.all([getSchedules(), getClosures()])
  const schedule = schedules.find((item) => item.branch === branch)
  return Boolean(schedule?.days.includes(weekdayOf(date))) && !isClosed(date, branch, closures)
}

export type BookingFormState = { ok: boolean; error?: string } | null

type StaffUser = Awaited<ReturnType<typeof requirePermission>>['user']

async function reportFailure(what: string, run: () => Promise<BookingFormState>): Promise<BookingFormState> {
  try {
    return await run()
  } catch (error) {
    logger.error(`${what} failed`, { error: String(error) })
    const refusal = notionRefusal(error)
    return { ok: false, error: refusal ? `ما اتحفظش: ${refusal}` : 'تعذّر الحفظ، حاول مرة أخرى' }
  }
}

export async function createManualBooking(_previous: BookingFormState, formData: FormData): Promise<BookingFormState> {
  const { payload, user } = await requirePermission('bookings')
  return reportFailure('manual booking', () => saveManualBooking(payload, user, formData))
}

const LOOKBACK_MONTHS = 3

async function existingPatient(payload: Payload, wanted: { phone: string; name: string }, except?: string): Promise<PatientMatch | null> {
  const current = toCairoDate(new Date()).slice(0, 7)
  const sheets = dataOf(await loadMonthsBookings({ payload }, monthsEnding(current, LOOKBACK_MONTHS)))
  return sheets ? findPatient(sheets, wanted, except) : null
}

const registeredAs = (match: PatientMatch) =>
  `«${match.booking.name}»${caseOwner(match.booking) ? ` مع ${caseOwner(match.booking)}` : ''} في شيت ${monthLabel(match.month)}`

export type PatientFill = Pick<Booking, 'name' | 'caseType' | 'procedure' | 'source' | 'country'>

export type PatientCheck = { by: 'phone' | 'name'; blocked: boolean; text: string; editHref: string; fill: PatientFill | null } | null

const checkInput = z.object({ phone: z.string().max(40), name: z.string().max(80) })

// A phone already in the sheet the booking goes to is refused; one from an earlier month is a returning patient.
async function isThisMonth(payload: Payload, match: PatientMatch): Promise<boolean> {
  return (await findMonth(payload))?.key === match.month
}

// Asked while the form is being filled, so the moderator sees the old registration before saving a second one.
export async function checkPatient(raw: unknown): Promise<PatientCheck> {
  const parsed = checkInput.safeParse(raw)
  if (!parsed.success) return null
  const { payload } = await requirePermission('bookings')
  const match = await existingPatient(payload, parsed.data)
  if (!match) return null
  const blocked = match.by === 'phone' && (await isThisMonth(payload, match))
  const query = new URLSearchParams({ month: match.month, show: 'all', booking: match.booking.notionPageId, edit: '1' })
  const { name, caseType, procedure, source, country } = match.booking
  return {
    by: match.by,
    blocked,
    text:
      match.by === 'name'
        ? `في حالة بنفس الاسم ${registeredAs(match)}`
        : blocked
          ? `الرقم ده متسجل الشهر ده باسم ${registeredAs(match)}`
          : `الرقم ده اتسجل قبل كده باسم ${registeredAs(match)}`,
    editHref: `/admin/bookings?${query}`,
    fill: match.by === 'phone' && !blocked ? { name, caseType, procedure, source, country } : null,
  }
}

async function saveManualBooking(payload: Payload, user: StaffUser, formData: FormData): Promise<BookingFormState> {
  const parsed = manualInput.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'راجع الاسم ورقم الموبايل والميعاد' }

  const { notify, branch, ...input } = parsed.data
  if (!(await isOpenDay(branch, input.date))) return { ok: false, error: 'اليوم المختار ليس من أيام الحجز في هذا الفرع' }
  const existing = await existingPatient(payload, input)
  if (existing?.by === 'phone' && (await isThisMonth(payload, existing)))
    return { ok: false, error: `الرقم ده متسجل الشهر ده باسم ${registeredAs(existing)}. حدّث التسجيل الموجود بدل ما تضيف واحد جديد.` }
  const month = await findMonth(payload)
  if (!month) return { ok: false, error: 'لم يتم العثور على شيت حجوزات الشهر في Notion' }
  if (outsideChoices(await getBookingChoices(month.dataSourceId), input)) return { ok: false, error: 'أحد الاختيارات غير موجود في شيت Notion' }

  const status = notify ? 'confirmed' : 'new'
  const email = user?.email ?? ''
  const staffName = user && 'name' in user && typeof user.name === 'string' ? user.name : email
  const registrar = await notionPersonFor({ email, name: staffName }, month.dataSourceId).catch(() => null)
  const signature = registrar ? '' : `سجّله ${staffName} من اللوحة`
  const fields: BookingFields = {
    ...input,
    phone: input.phone.replace(/\s+/g, ''),
    mode: branch === 'online' ? 'online' : 'clinic',
    dayLabel: dayLabelFor(branch, weekdayOf(input.date)),
    status,
    attendance: 'unknown',
    outcome: 'unknown',
    followUp: 'unknown',
    notes: [input.notes, signature].filter(Boolean).join('\n'),
  }
  const bookingId = await createBooking(month.dataSourceId, fields, registrar)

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
          phone: fields.phone,
          patientName: fields.name,
          template: await composeMessage(template, { name: fields.name, date: input.date, branch }),
        },
        `booking-${bookingId}-${status}-${input.date}`,
      )
    }
  }

  revalidatePath('/admin/bookings')
  return { ok: true }
}

export async function editBooking(_previous: BookingFormState, formData: FormData): Promise<BookingFormState> {
  const { payload, user } = await requirePermission('bookings')
  return reportFailure('booking edit', () => saveBookingEdit(payload, user, formData))
}

async function saveBookingEdit(payload: Payload, user: StaffUser, formData: FormData): Promise<BookingFormState> {
  const parsed = editInput.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'راجع الاسم ورقم الموبايل والقيم المكتوبة' }

  const { bookingId, month: monthKey, phone, ...input } = parsed.data
  const month = await findMonth(payload, monthKey)
  if (!month) return { ok: false, error: 'لم يتم العثور على شيت حجوزات الشهر في Notion' }
  const booking = await getBooking(bookingId, month.dataSourceId)
  if (!booking) return { ok: false, error: 'هذا الحجز غير موجود في شيت الشهر' }
  if (outsideChoices(await getBookingChoices(month.dataSourceId), input)) return { ok: false, error: 'أحد الاختيارات غير موجود في شيت Notion' }

  // Without access to patient phones the field is not shown, so the number in Notion stays as it is.
  const nextPhone = can(user, 'patientData') && phone !== undefined ? phone.replace(/\s+/g, '') : booking.phone
  if (nextPhone !== booking.phone) {
    const existing = await existingPatient(payload, { phone: nextPhone, name: '' }, bookingId)
    if (existing?.month === month.key) return { ok: false, error: `الرقم ده متسجل في نفس الشهر باسم ${registeredAs(existing)}` }
  }
  await updateBooking(month.dataSourceId, bookingId, { ...input, phone: nextPhone })
  revalidatePath('/admin/bookings')
  return { ok: true }
}

// Kept per device in a cookie, like the theme; it holds column names only.
export async function saveBookingColumns(formData: FormData): Promise<void> {
  const { payload } = await requirePermission('bookings')
  const picked = parseBookingColumns(formData.getAll('column').map(String).join(','))
  const restore = formData.get('restore') === 'on'
  const jar = await cookies()
  if (restore) jar.delete(BOOKING_COLUMNS_COOKIE)
  else
    jar.set(BOOKING_COLUMNS_COOKIE, picked.join(','), {
      httpOnly: true,
      sameSite: 'lax',
      secure: getEnv().SITE_URL.startsWith('https://'),
      path: payload.config.routes.admin,
      maxAge: 60 * 60 * 24 * 400,
    })
  revalidatePath(`${payload.config.routes.admin}/bookings`)
}
