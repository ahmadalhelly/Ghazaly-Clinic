import type { BranchId, Weekday } from '@/domain/branch'
import type { BookingSource, BookingStatus } from '@/domain/booking'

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

export function formatDay(isoDate: string): string {
  return dayFormatter.format(new Date(`${isoDate}T12:00:00Z`))
}
