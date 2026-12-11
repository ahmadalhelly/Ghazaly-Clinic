import type { Booking } from '@/domain/booking'

import { ATTENDANCE_LABEL, BRANCH_LABEL, FOLLOW_UP_LABEL, OUTCOME_LABEL, PAYMENT_LABEL, SOURCE_LABEL, STATUS_LABEL } from './labels'

export type FilterKind = 'text' | 'choice' | 'number' | 'date' | 'check'

type Value = string | number | boolean | null

export type FilterField = { key: string; label: string; kind: FilterKind; options?: { value: string; label: string }[]; private?: boolean }

type FieldReader = FilterField & { read: (booking: Booking) => Value }

const choices = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).filter((value) => value !== 'unknown').map((value) => ({ value, label: labels[value] }))

const known = (value: string) => (value === 'unknown' ? null : value)

const FIELDS: FieldReader[] = [
  { key: 'name', label: 'الاسم', kind: 'text', read: (booking) => booking.name },
  { key: 'phone', label: 'الموبايل', kind: 'text', private: true, read: (booking) => booking.phone },
  { key: 'date', label: 'تاريخ الفحص', kind: 'date', read: (booking) => booking.date?.slice(0, 10) ?? null },
  { key: 'day', label: 'اليوم / الفرع', kind: 'text', read: (booking) => booking.dayLabel },
  { key: 'branch', label: 'الفرع', kind: 'choice', options: choices(BRANCH_LABEL), read: (booking) => booking.branch },
  {
    key: 'mode',
    label: 'الفحص',
    kind: 'choice',
    options: [
      { value: 'clinic', label: 'في العيادة' },
      { value: 'online', label: 'أونلاين' },
    ],
    read: (booking) => booking.mode,
  },
  { key: 'status', label: 'حالة الحجز', kind: 'choice', options: choices(STATUS_LABEL), read: (booking) => booking.status },
  { key: 'attendance', label: 'حضر الفحص؟', kind: 'choice', options: choices(ATTENDANCE_LABEL), read: (booking) => known(booking.attendance) },
  { key: 'outcome', label: 'تمت العملية؟', kind: 'choice', options: choices(OUTCOME_LABEL), read: (booking) => known(booking.outcome) },
  { key: 'followUp', label: 'تمت المتابعة؟', kind: 'choice', options: choices(FOLLOW_UP_LABEL), read: (booking) => known(booking.followUp) },
  { key: 'source', label: 'المنصة', kind: 'choice', options: choices(SOURCE_LABEL), read: (booking) => known(booking.source) },
  { key: 'caseType', label: 'نوع الحالة', kind: 'text', read: (booking) => booking.caseType },
  { key: 'procedure', label: 'الإجراء', kind: 'text', read: (booking) => booking.procedure },
  { key: 'country', label: 'الدولة', kind: 'text', read: (booking) => booking.country },
  { key: 'payment', label: 'طريقة الدفع', kind: 'choice', options: choices(PAYMENT_LABEL), read: (booking) => known(booking.payment) },
  { key: 'amount', label: 'قيمة التحويل', kind: 'number', read: (booking) => booking.transferAmount },
  { key: 'proof', label: 'سكرين التحويل', kind: 'check', private: true, read: (booking) => booking.transferProofs.length > 0 },
  { key: 'notes', label: 'ملاحظات', kind: 'text', read: (booking) => booking.notes },
  { key: 'registeredBy', label: 'سجّله', kind: 'text', read: (booking) => booking.registeredBy },
  { key: 'followedBy', label: 'تابعه', kind: 'text', read: (booking) => booking.lastEditedBy },
  { key: 'createdAt', label: 'تاريخ التسجيل', kind: 'date', read: (booking) => booking.createdAt.slice(0, 10) },
]

export const FILTER_OPERATORS: Record<FilterKind, { value: string; label: string; needsValue: boolean }[]> = {
  text: [
    { value: 'has', label: 'يحتوي على', needsValue: true },
    { value: 'lacks', label: 'لا يحتوي على', needsValue: true },
    { value: 'is', label: 'يساوي', needsValue: true },
    { value: 'empty', label: 'فاضي', needsValue: false },
    { value: 'filled', label: 'مش فاضي', needsValue: false },
  ],
  choice: [
    { value: 'is', label: 'هو', needsValue: true },
    { value: 'not', label: 'ليس', needsValue: true },
    { value: 'empty', label: 'فاضي', needsValue: false },
    { value: 'filled', label: 'مش فاضي', needsValue: false },
  ],
  number: [
    { value: 'eq', label: '=', needsValue: true },
    { value: 'gt', label: 'أكبر من', needsValue: true },
    { value: 'lt', label: 'أقل من', needsValue: true },
    { value: 'empty', label: 'فاضي', needsValue: false },
    { value: 'filled', label: 'مش فاضي', needsValue: false },
  ],
  date: [
    { value: 'is', label: 'يوم', needsValue: true },
    { value: 'after', label: 'بعد', needsValue: true },
    { value: 'before', label: 'قبل', needsValue: true },
    { value: 'empty', label: 'فاضي', needsValue: false },
    { value: 'filled', label: 'مش فاضي', needsValue: false },
  ],
  check: [
    { value: 'yes', label: 'موجود', needsValue: false },
    { value: 'no', label: 'مش موجود', needsValue: false },
  ],
}

export type FilterRule = { field: string; op: string; value: string }

export type FilterMatch = 'all' | 'any'

export function filterFields(showPrivate: boolean): FilterField[] {
  return FIELDS.filter((field) => showPrivate || !field.private).map(({ key, label, kind, options }) => ({ key, label, kind, options }))
}

const SEPARATOR = '~'

export const encodeRule = (rule: FilterRule) => [rule.field, rule.op, rule.value].join(SEPARATOR)

// Rules arrive from the address bar, so anything that does not name a known field and operator is dropped.
export function decodeRules(raw: string[], showPrivate: boolean): FilterRule[] {
  return raw.slice(0, 12).flatMap((text) => {
    const [field = '', op = '', ...rest] = text.split(SEPARATOR)
    const value = rest.join(SEPARATOR).slice(0, 120)
    const reader = FIELDS.find((item) => item.key === field && (showPrivate || !item.private))
    const operator = reader && FILTER_OPERATORS[reader.kind].find((item) => item.value === op)
    if (!reader || !operator || (operator.needsValue && value.trim() === '')) return []
    return [{ field, op, value: operator.needsValue ? value : '' }]
  })
}

const normalize = (text: string) => text.trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')

function matches(rule: FilterRule, booking: Booking): boolean {
  const reader = FIELDS.find((item) => item.key === rule.field)
  if (!reader) return true
  const raw = reader.read(booking)
  const blank = raw === null || raw === '' || raw === false
  if (rule.op === 'empty') return blank
  if (rule.op === 'filled') return !blank
  if (reader.kind === 'check') return rule.op === 'yes' ? raw === true : raw !== true
  if (blank) return rule.op === 'lacks' || rule.op === 'not'
  if (reader.kind === 'number') {
    const target = Number(rule.value)
    if (!Number.isFinite(target)) return true
    const amount = Number(raw)
    return rule.op === 'eq' ? amount === target : rule.op === 'gt' ? amount > target : amount < target
  }
  if (reader.kind === 'date') {
    const day = String(raw)
    return rule.op === 'is' ? day === rule.value : rule.op === 'after' ? day > rule.value : day < rule.value
  }
  const text = normalize(String(raw))
  const wanted = normalize(rule.value)
  if (rule.op === 'has') return text.includes(wanted)
  if (rule.op === 'lacks') return !text.includes(wanted)
  if (rule.op === 'not') return text !== wanted
  return text === wanted
}

export function applyRules(bookings: Booking[], rules: FilterRule[], match: FilterMatch): Booking[] {
  if (rules.length === 0) return bookings
  return bookings.filter((booking) => (match === 'any' ? rules.some((rule) => matches(rule, booking)) : rules.every((rule) => matches(rule, booking))))
}
