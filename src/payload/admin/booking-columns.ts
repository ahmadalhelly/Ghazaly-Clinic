export const BOOKING_COLUMNS = [
  { key: 'date', label: 'تاريخ الفحص' },
  { key: 'patient', label: 'المريض' },
  { key: 'day', label: 'اليوم / الفرع' },
  { key: 'mode', label: 'الفحص' },
  { key: 'caseType', label: 'نوع الحالة' },
  { key: 'procedure', label: 'الإجراء' },
  { key: 'source', label: 'المنصة' },
  { key: 'country', label: 'الدولة' },
  { key: 'status', label: 'حالة الحجز' },
  { key: 'attendance', label: 'حضر الفحص؟' },
  { key: 'outcome', label: 'تمت العملية؟' },
  { key: 'followUp', label: 'تمت المتابعة؟' },
  { key: 'payment', label: 'طريقة الدفع' },
  { key: 'amount', label: 'قيمة التحويل' },
  { key: 'notes', label: 'ملاحظات' },
  { key: 'registeredBy', label: 'سجّله' },
  { key: 'followedBy', label: 'تابعه' },
  { key: 'createdAt', label: 'تاريخ التسجيل' },
] as const

export type BookingColumn = (typeof BOOKING_COLUMNS)[number]['key']

export const DEFAULT_BOOKING_COLUMNS: BookingColumn[] = ['date', 'patient', 'day', 'caseType', 'source', 'status', 'registeredBy', 'followedBy']

export const BOOKING_COLUMNS_COOKIE = 'gz-booking-columns'

const KEYS = new Set<string>(BOOKING_COLUMNS.map((column) => column.key))

export function parseBookingColumns(raw: string | undefined): BookingColumn[] {
  const picked = (raw ?? '').split(',').filter((key): key is BookingColumn => KEYS.has(key))
  return picked.length > 0 ? picked : DEFAULT_BOOKING_COLUMNS
}
