import type { Booking } from '@/domain/booking'

export const LEAD_STAGES = [
  { id: 'inquiry', label: 'استفسار' },
  { id: 'consult', label: 'كشف محجوز' },
  { id: 'decided', label: 'عملية متحددة' },
  { id: 'done', label: 'اتعملت' },
  { id: 'followup', label: 'متابعة' },
] as const

export type LeadStage = (typeof LEAD_STAGES)[number]['id']
export type BookingStage = Exclude<LeadStage, 'inquiry'>

export function stageOf(booking: Booking, today: string): BookingStage | null {
  if (booking.status === 'cancelled' || booking.outcome === 'cancelled') return null
  if (booking.status === 'followUp' || booking.outcome === 'hesitant') return 'followup'
  if (booking.outcome === 'done') return 'done'
  if (booking.outcome === 'preparing') return 'decided'
  if (!booking.date || booking.date >= today) return 'consult'
  return 'followup'
}

export function stageLabel(stage: LeadStage): string {
  return LEAD_STAGES.find((item) => item.id === stage)?.label ?? ''
}
