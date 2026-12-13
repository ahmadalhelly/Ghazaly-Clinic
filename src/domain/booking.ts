import type { BranchId } from './branch'

export type BookingStatus = 'new' | 'confirmed' | 'rescheduled' | 'followUp' | 'cancelled'

export type Attendance = 'attended' | 'noShow' | 'postponed' | 'unknown'

export type OperationOutcome = 'done' | 'preparing' | 'hesitant' | 'cancelled' | 'unknown'

export type BookingSource = 'callCenter' | 'facebook' | 'instagram' | 'tiktok' | 'whatsapp' | 'messenger' | 'website' | 'unknown'

export type ConsultationMode = 'clinic' | 'online'

export type FollowUp = 'done' | 'inProgress' | 'no' | 'other' | 'unknown'

export type PaymentMethod = 'awaitingTransfer' | 'cash' | 'instapay' | 'vodafoneCash' | 'unknown'

export type Attachment = { name: string; url: string }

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
  dayLabel: string | null
  procedure: string | null
  country: string | null
  followUp: FollowUp
  payment: PaymentMethod
  transferAmount: number | null
  transferProofs: Attachment[]
  registeredBy: string | null
  lastEditedBy: string | null
  followedUpBy: string | null
  lastEditedAt: string | null
  notionUrl: string | null
}

// The case belongs to whoever follows the patient up; bots register many rows, so their name never counts.
export const caseOwner = (booking: Booking): string | null => booking.followedUpBy ?? booking.registeredBy

export type BookingMonth = {
  pageId: string
  key: string
  dataSourceId: string
}

// Everything staff can write to a booking row. Free-choice columns hold option names exactly as they are in Notion.
export type BookingFields = {
  name: string
  phone: string
  mode: ConsultationMode | null
  date: string | null
  dayLabel: string | null
  status: BookingStatus
  attendance: Attendance
  outcome: OperationOutcome
  followUp: FollowUp
  source: BookingSource
  country: string | null
  caseType: string | null
  procedure: string | null
  payment: PaymentMethod
  transferAmount: number | null
  notes: string
}

export type BookingChoices = { days: string[]; countries: string[]; caseTypes: string[]; procedures: string[] }
