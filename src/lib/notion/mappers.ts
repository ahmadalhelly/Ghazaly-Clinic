import type { BranchId, BranchSchedule, Weekday } from '@/domain/branch'
import type { Attendance, Booking, BookingSource, BookingStatus, ConsultationMode, FollowUp, OperationOutcome, PaymentMethod } from '@/domain/booking'
import type { Closure } from '@/domain/closure'
import type { Expense, ExpenseCategory, Funding, Money } from '@/domain/finance'
import type { ProcedurePrice } from '@/domain/procedure'
import { toCairoDate } from '@/lib/dates'

import {
  readCheckbox,
  readDate,
  readFiles,
  readMentionedDate,
  readNumber,
  readOption,
  readOptions,
  readPeople,
  readText,
  type NotionPage,
} from './read-property'

// Every Notion property name used by the site lives in this file. Noor (n8n) reads the same
// databases, so names are matched exactly as the clinic typed them, typos included.

const BRANCH_BY_NAME: Record<string, BranchId> = { طنطا: 'tanta', التجمع: 'tagamoa', أونلاين: 'online' }
const BRANCH_NAME: Record<BranchId, string> = { tanta: 'طنطا', tagamoa: 'التجمع', online: 'أونلاين' }

const WEEKDAY_BY_NAME: Record<string, Weekday> = {
  السبت: 'sat',
  الأحد: 'sun',
  الإثنين: 'mon',
  الثلاثاء: 'tue',
  الأربعاء: 'wed',
  الخميس: 'thu',
  الجمعة: 'fri',
}
const WEEKDAY_NAME = Object.fromEntries(Object.entries(WEEKDAY_BY_NAME).map(([name, day]) => [day, name])) as Record<Weekday, string>

export function toBranchSchedule(page: NotionPage): BranchSchedule | null {
  const branch = BRANCH_BY_NAME[readText(page, 'الفرع')]
  if (!branch) return null
  const days = readOptions(page, 'الأيام المتاحة').flatMap((name) => WEEKDAY_BY_NAME[name] ?? [])
  return { notionPageId: page.id, branch, days, hours: readText(page, 'التوقيت') }
}

export function fromBranchSchedule(change: Pick<BranchSchedule, 'days' | 'hours'>) {
  return {
    'الأيام المتاحة': { multi_select: change.days.map((day) => ({ name: WEEKDAY_NAME[day] })) },
    التوقيت: { rich_text: [{ text: { content: change.hours } }] },
  }
}

export function toClosure(page: NotionPage): Closure | null {
  const period = readDate(page, 'الفترة')
  if (!period) return null
  const branchName = readOption(page, 'الفرع')
  const branch = branchName === 'الكل' || branchName === null ? 'all' : BRANCH_BY_NAME[branchName]
  if (!branch) return null
  return {
    notionPageId: page.id,
    reason: readText(page, 'السبب'),
    from: period.start.slice(0, 10),
    to: (period.end ?? period.start).slice(0, 10),
    branch,
    isActive: readCheckbox(page, 'مفعّلة'),
  }
}

export function fromClosure(closure: Omit<Closure, 'notionPageId'>) {
  return {
    السبب: { title: [{ text: { content: closure.reason } }] },
    الفترة: { date: { start: closure.from, end: closure.to === closure.from ? null : closure.to } },
    الفرع: { select: { name: closure.branch === 'all' ? 'الكل' : BRANCH_NAME[closure.branch] } },
    مفعّلة: { checkbox: closure.isActive },
  }
}

export function fromClosureActive(isActive: boolean) {
  return { مفعّلة: { checkbox: isActive } }
}

const STATUS_BY_NAME: Record<string, BookingStatus> = {
  جديد: 'new',
  مؤكد: 'confirmed',
  مرحل: 'rescheduled',
  'حالة متابعة': 'followUp',
  إلغاء: 'cancelled',
}
const STATUS_NAME = Object.fromEntries(Object.entries(STATUS_BY_NAME).map(([name, status]) => [status, name])) as Record<BookingStatus, string>

const ATTENDANCE_BY_NAME: Record<string, Attendance> = { '✅ نعم': 'attended', '❌ لا': 'noShow', '🔜 تأجيل': 'postponed' }

const OUTCOME_BY_NAME: Record<string, OperationOutcome> = {
  '✅ نعم': 'done',
  '✍️ تحت التجهيز': 'preparing',
  '🔄️ متردد': 'hesitant',
  '❌ إلغاء': 'cancelled',
}

const OUTCOME_NAME = Object.fromEntries(Object.entries(OUTCOME_BY_NAME).map(([name, outcome]) => [outcome, name])) as Record<
  Exclude<OperationOutcome, 'unknown'>,
  string
>

const SOURCE_BY_NAME: Record<string, BookingSource> = {
  'Call Center 📞': 'callCenter',
  Facebook: 'facebook',
  Instagram: 'instagram',
  Tiktok: 'tiktok',
  WhatsApp: 'whatsapp',
  messenger: 'messenger',
  الموقع: 'website',
}

const FOLLOW_UP_BY_NAME: Record<string, FollowUp> = {
  '✅ نعم': 'done',
  '✍️ جاري المتابعة': 'inProgress',
  '❌ لا': 'no',
  'أخرى - NOTES': 'other',
}

const PAYMENT_BY_NAME: Record<string, PaymentMethod> = {
  '♾️ في انتظار التحويل': 'awaitingTransfer',
  '💰 نقدي': 'cash',
  '💳 انستا باي': 'instapay',
  '🏧 فودافون كاش': 'vodafoneCash',
}

const MODE_BY_NAME: Record<string, ConsultationMode> = { 'في العيادة': 'clinic', أونلاين: 'online' }

// The "Day" select mixes weekday and branch ("الأحد - طنطا"), and older rows have only the weekday.
export function branchFromDayLabel(label: string | null): BranchId | null {
  if (!label) return null
  if (label.includes('أونلاين')) return 'online'
  if (label.includes('التجمع')) return 'tagamoa'
  if (label.includes('طنطا')) return 'tanta'
  return null
}

export function toBooking(page: NotionPage): Booking {
  const mode = MODE_BY_NAME[readOption(page, 'الفحص') ?? '']
  const dayLabel = readOption(page, 'Day')
  const branch = branchFromDayLabel(dayLabel) ?? (mode === 'online' ? 'online' : null)
  return {
    notionPageId: page.id,
    name: readText(page, 'Name'),
    phone: readText(page, 'Phone'),
    branch,
    mode: mode ?? null,
    date: readDate(page, 'تاريخ الفحص')?.start ?? null,
    status: STATUS_BY_NAME[readOption(page, 'حالة الحجز') ?? ''] ?? 'new',
    attendance: ATTENDANCE_BY_NAME[readOption(page, 'حضر الفحص؟') ?? ''] ?? 'unknown',
    outcome: OUTCOME_BY_NAME[readOption(page, 'تمت العملية؟') ?? ''] ?? 'unknown',
    source: SOURCE_BY_NAME[readOption(page, 'Platform') ?? ''] ?? 'unknown',
    caseType: readOption(page, 'نوع الحالة'),
    notes: readText(page, 'NOTES'),
    createdAt: page.created_time,
    dayLabel,
    procedure: readOption(page, 'الإجراء'),
    country: readOption(page, 'الدولة'),
    followUp: FOLLOW_UP_BY_NAME[readOption(page, 'تمت المتابعة؟') ?? ''] ?? 'unknown',
    payment: PAYMENT_BY_NAME[readOption(page, 'طريقة الدفع') ?? ''] ?? 'unknown',
    transferAmount: readNumber(page, 'قيمة التحويل'),
    transferProofs: readFiles(page, 'سكرين التحويل'),
    registeredBy: readPeople(page, 'Registered By')[0] ?? null,
    lastEditedBy: readPeople(page, 'Followed-up By')[0] ?? null,
    lastEditedAt: page.last_edited_time ?? null,
    notionUrl: page.url ?? null,
  }
}

export type NewBooking = {
  name: string
  phone: string
  branch: BranchId
  date: string
  source: BookingSource
  status: Extract<BookingStatus, 'new' | 'confirmed'>
  notes: string
}

// Only the combined "weekday - branch" labels the clinic already uses are written; anything else stays empty.
const DAY_LABEL: Partial<Record<`${BranchId}:${Weekday}`, string>> = {
  'tanta:sun': 'الأحد - طنطا',
  'tanta:wed': 'الأربعاء - طنطا',
  'tagamoa:tue': 'الثلاثاء - التجمع',
}

const SOURCE_NAME = Object.fromEntries(Object.entries(SOURCE_BY_NAME).map(([name, source]) => [source, name])) as Partial<
  Record<BookingSource, string>
>

export function fromNewBooking(booking: NewBooking, weekday: Weekday) {
  const day = booking.branch === 'online' ? 'أونلاين' : DAY_LABEL[`${booking.branch}:${weekday}`]
  const source = SOURCE_NAME[booking.source]
  const text = (content: string) => ({ rich_text: content ? [{ text: { content } }] : [] })
  return {
    Name: { title: [{ text: { content: booking.name } }] },
    Phone: text(booking.phone),
    الفحص: { select: { name: booking.branch === 'online' ? 'أونلاين' : 'في العيادة' } },
    'تاريخ الفحص': { date: { start: booking.date } },
    'حالة الحجز': { select: { name: STATUS_NAME[booking.status] } },
    NOTES: text(booking.notes),
    ...(day && { Day: { select: { name: day } } }),
    ...(source && { Platform: { select: { name: source } } }),
  }
}

export function fromBookingStatus(status: BookingStatus) {
  return { 'حالة الحجز': { select: { name: STATUS_NAME[status] } } }
}

export function fromOutcome(outcome: Exclude<OperationOutcome, 'unknown'>) {
  return { 'تمت العملية؟': { status: { name: OUTCOME_NAME[outcome] } } }
}

const PROCEDURE_KIND: Record<string, ProcedurePrice['kind']> = { كشف: 'consultation', عملية: 'operation', حقن: 'injection' }

export function toProcedurePrice(page: NotionPage): ProcedurePrice | null {
  const name = readText(page, 'Operation Name')
  if (!name) return null
  return {
    notionPageId: page.id,
    name,
    kind: PROCEDURE_KIND[readOption(page, 'Procedure') ?? ''] ?? 'unknown',
    category: readText(page, 'Category'),
    tantaPriceEgp: readNumber(page, 'Tanta Price (EGP)'),
    cairoPriceEgp: readNumber(page, 'Cairo Price (EGP)'),
    isActiveInBot: readCheckbox(page, 'مفعّل في البوت'),
  }
}

// Month rows are created by automation just before midnight Cairo time, and most have no Date set,
// so the month comes from Date, then the date mentioned in the title, then the creation time in Cairo.
export function monthKeyOf(page: NotionPage): string {
  const day = readDate(page, 'Date')?.start ?? readMentionedDate(page, 'Name') ?? toCairoDate(new Date(page.created_time))
  return day.slice(0, 7)
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// The finance sheets label each row with a month name only; the year comes from the row's date.
// A December salary paid in early January still belongs to December of the previous year.
function accountingMonth(page: NotionPage, dateProperty: string): string {
  const day = readDate(page, dateProperty)?.start ?? toCairoDate(new Date(page.created_time))
  const year = Number(day.slice(0, 4))
  const dated = Number(day.slice(5, 7))
  const labelled = MONTH_NAMES.indexOf(readOption(page, 'Month') ?? '') + 1
  if (!labelled) return day.slice(0, 7)
  const shift = labelled - dated > 6 ? -1 : dated - labelled > 6 ? 1 : 0
  return `${year + shift}-${String(labelled).padStart(2, '0')}`
}

function readMoney(page: NotionPage): Money {
  return { egp: readNumber(page, 'Value 🇪🇬') ?? 0, usd: readNumber(page, 'Value 🇺🇸') ?? 0 }
}

const CATEGORY_BY_NAME: Record<string, ExpenseCategory> = {
  Facebook: 'facebookAds',
  Instagram: 'instagramAds',
  Tiktok: 'tiktokAds',
  'Moderation Salary': 'moderation',
  'Video Editing': 'videoEditing',
  Commission: 'commission',
  Bonus: 'bonus',
  'Ai Automation System': 'automation',
  'Operation Cost': 'operations',
}

export function toExpense(page: NotionPage): Expense {
  return {
    notionPageId: page.id,
    month: accountingMonth(page, 'Payment Date'),
    category: CATEGORY_BY_NAME[readOption(page, 'Platform') ?? ''] ?? 'other',
    amount: readMoney(page),
    isPaid: readOption(page, 'Status') === 'Paid ✅',
  }
}

export function toFunding(page: NotionPage): Funding {
  return {
    notionPageId: page.id,
    month: accountingMonth(page, 'Transfer date'),
    amount: readMoney(page),
    isCarriedOver: readOption(page, 'Balance? 🧾') === 'رصيد مرحل',
  }
}
