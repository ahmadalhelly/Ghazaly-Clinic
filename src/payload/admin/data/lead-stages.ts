import type { Booking } from '@/domain/booking'

export const LEAD_STAGES = [
  { id: 'inquiry', label: 'استفسار', about: 'بدأ حجز على الموقع وماكملش' },
  { id: 'consult', label: 'كشف محجوز', about: 'ميعاد كشفه لسه جاي' },
  { id: 'overdue', label: 'ميعاده عدّى', about: 'محدش سجّل حضر ولا لأ' },
  { id: 'decided', label: 'عملية متحددة', about: 'بيجهّز للعملية' },
  { id: 'done', label: 'اتعملت', about: 'العملية تمت' },
  { id: 'followup', label: 'متابعة', about: 'محتاج مكالمة تكمّل معاه' },
] as const

export type LeadStage = (typeof LEAD_STAGES)[number]['id']
export type BookingStage = Exclude<LeadStage, 'inquiry'>

// A passed appointment is a fact of the date, so nobody can move a client into that stage.
export const MOVE_TARGETS = ['consult', 'decided', 'done', 'followup'] as const
export type MoveTarget = (typeof MOVE_TARGETS)[number]

export const isMoveTarget = (stage: LeadStage): stage is MoveTarget => MOVE_TARGETS.some((target) => target === stage)

export function neighbourStage(stage: LeadStage, step: -1 | 1): MoveTarget | null {
  if (stage === 'inquiry') return null
  if (stage === 'overdue') return step === 1 ? 'decided' : null
  return MOVE_TARGETS[MOVE_TARGETS.indexOf(stage) + step] ?? null
}

export function stageOf(booking: Booking, today: string): BookingStage | null {
  if (booking.status === 'cancelled' || booking.outcome === 'cancelled') return null
  if (booking.status === 'followUp' || booking.outcome === 'hesitant') return 'followup'
  if (booking.outcome === 'done') return 'done'
  if (booking.outcome === 'preparing') return 'decided'
  if (!booking.date || booking.date >= today) return 'consult'
  return booking.attendance === 'unknown' ? 'overdue' : 'followup'
}

export function followUpReason(booking: Booking): string {
  if (booking.outcome === 'hesitant') return 'متردد في العملية'
  if (booking.attendance === 'noShow') return 'ماحضرش الكشف'
  if (booking.attendance === 'postponed') return 'أجّل الكشف'
  if (booking.status === 'followUp') return 'متسجل «متابعة» في نوشن'
  return 'حضر ولسه مفيش قرار'
}

// The nearest appointment leads the upcoming column; everywhere else the latest one does.
export function byAppointment(stage: LeadStage): (a: Booking, b: Booking) => number {
  const latestFirst = (a: Booking, b: Booking) => (b.date ?? '').localeCompare(a.date ?? '')
  return stage === 'consult' ? (a, b) => latestFirst(b, a) : latestFirst
}
