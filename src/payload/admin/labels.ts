import type { BranchId, Weekday } from '@/domain/branch'
import type { Attendance, BookingSource, BookingStatus, FollowUp, OperationOutcome, PaymentMethod } from '@/domain/booking'
import type { ExpenseCategory } from '@/domain/finance'
import { toCairoDate } from '@/lib/dates'

import type { Tone } from './ui/Status'

export const BRANCH_LABEL: Record<BranchId, string> = { tanta: 'طنطا', tagamoa: 'التجمع الخامس', online: 'أونلاين' }

export const WEEKDAY_LABEL: Record<Weekday, string> = {
  sat: 'السبت',
  sun: 'الأحد',
  mon: 'الإثنين',
  tue: 'الثلاثاء',
  wed: 'الأربعاء',
  thu: 'الخميس',
  fri: 'الجمعة',
}

export const STATUS_LABEL: Record<BookingStatus, string> = {
  new: 'جديد',
  confirmed: 'مؤكد',
  rescheduled: 'اتأجل',
  followUp: 'متابعة',
  cancelled: 'اتلغى',
}

export const STATUS_TONE: Record<BookingStatus, Tone> = {
  new: 'info',
  confirmed: 'ok',
  rescheduled: 'warn',
  followUp: 'gold',
  cancelled: 'neutral',
}

export const SOURCE_LABEL: Record<BookingSource, string> = {
  callCenter: 'كول سنتر',
  facebook: 'فيسبوك',
  instagram: 'انستجرام',
  tiktok: 'تيك توك',
  whatsapp: 'واتساب',
  messenger: 'ماسنجر',
  website: 'الموقع',
  unknown: 'غير محدد',
}

export const ATTENDANCE_LABEL: Record<Attendance, string> = { attended: 'حضر', noShow: 'ماحضرش', postponed: 'أجّل', unknown: '' }

export const OUTCOME_LABEL: Record<OperationOutcome, string> = {
  done: 'اتعملت',
  preparing: 'تحت التجهيز',
  hesitant: 'متردد',
  cancelled: 'اتلغت',
  unknown: '',
}

export const FOLLOW_UP_LABEL: Record<FollowUp, string> = {
  done: 'اتابع',
  inProgress: 'جاري المتابعة',
  no: 'لأ',
  other: 'أخرى (في الملاحظات)',
  unknown: '',
}

export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  awaitingTransfer: 'مستني التحويل',
  cash: 'نقدي',
  instapay: 'انستا باي',
  vodafoneCash: 'فودافون كاش',
  unknown: '',
}

const monthFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' })

export function formatMonth(key: string): string {
  return /^\d{4}-\d{2}$/.test(key) ? monthFormatter.format(new Date(`${key}-15T12:00:00Z`)) : 'الشيت المحفوظ'
}

const dayFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

const dateTimeFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Africa/Cairo',
})

export function formatDateTime(instant: string): string {
  return dateTimeFormatter.format(new Date(instant))
}

// Access that ends at midnight reads as the last working day, not as the first minute of the day after.
export function formatAccessEnd(instant: string): string {
  const day = toCairoDate(new Date(Date.parse(instant) - 1))
  return toCairoDate(new Date(instant)) === day ? `لحد ${formatDateTime(instant)}` : `آخر يوم ${formatDay(day)}`
}

export function formatDay(isoDate: string): string {
  return dayFormatter.format(new Date(`${isoDate}T12:00:00Z`))
}

export const EXPENSE_LABEL: Record<ExpenseCategory, string> = {
  facebookAds: 'إعلانات فيسبوك',
  instagramAds: 'إعلانات إنستجرام',
  tiktokAds: 'إعلانات تيك توك',
  moderation: 'رواتب المودريشن',
  videoEditing: 'المونتاج',
  commission: 'العمولات',
  bonus: 'المكافآت',
  automation: 'أنظمة الذكاء الاصطناعي',
  operations: 'تكاليف التشغيل',
  other: 'أخرى',
}
