import type { BranchId } from './branch'

export type BookingStatus = 'new' | 'confirmed' | 'rescheduled' | 'followUp' | 'cancelled'

export type Attendance = 'attended' | 'noShow' | 'postponed' | 'unknown'

export type OperationOutcome = 'done' | 'preparing' | 'hesitant' | 'cancelled' | 'unknown'

export type BookingSource = 'callCenter' | 'facebook' | 'instagram' | 'tiktok' | 'whatsapp' | 'messenger' | 'website' | 'unknown'

export type ConsultationMode = 'clinic' | 'online'

export type Booking = {
  notionPageId: string
  name: string
  phone: string
  branch: BranchId | null
  mode: ConsultationMode | null
  date: string | null
  status: BookingStatus
  attendance: Attendance
  outcome: OperationOutcome
  source: BookingSource
  caseType: string | null
  notes: string
  createdAt: string
}
