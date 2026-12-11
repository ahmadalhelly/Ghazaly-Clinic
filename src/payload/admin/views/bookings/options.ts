import type { BranchId } from '@/domain/branch'
import type { BookingChoices, BookingSource, BookingStatus } from '@/domain/booking'

import { type EditorOptions } from '../../components/BookingEditor'
import { ATTENDANCE_LABEL, FOLLOW_UP_LABEL, OUTCOME_LABEL, PAYMENT_LABEL, SOURCE_LABEL, STATUS_LABEL } from '../../labels'

export const STATUSES = Object.keys(STATUS_LABEL) as BookingStatus[]

export const QUICK_FILTERS = [
  ...STATUSES.map((status) => ({ key: status, label: STATUS_LABEL[status] })),
  { key: 'attended', label: 'حضر' },
  { key: 'noShow', label: 'ماحضرش' },
]

export const listParam = (value: string | string[] | undefined): string[] => (Array.isArray(value) ? value : value ? [value] : [])
export const BRANCHES: BranchId[] = ['tanta', 'tagamoa', 'online']
export const MANUAL_SOURCES: BookingSource[] = ['callCenter', 'whatsapp', 'facebook', 'instagram', 'tiktok', 'messenger', 'website']
export const HORIZON_DAYS = 60
export const NO_CHOICES: BookingChoices = { days: [], countries: [], caseTypes: [], procedures: [] }
const optionsOf = <T extends string>(labels: Record<T, string>, unknownLabel = 'غير محدد') =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] || unknownLabel }))

export const EDITOR_OPTIONS: EditorOptions = {
  statuses: optionsOf(STATUS_LABEL),
  attendance: optionsOf(ATTENDANCE_LABEL),
  outcomes: optionsOf(OUTCOME_LABEL),
  followUps: optionsOf(FOLLOW_UP_LABEL),
  sources: optionsOf(SOURCE_LABEL),
  payments: optionsOf(PAYMENT_LABEL),
  modes: [
    { value: 'clinic', label: 'في العيادة' },
    { value: 'online', label: 'أونلاين' },
  ],
}
