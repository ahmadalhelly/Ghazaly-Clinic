import type { Picture } from './media'

export type BranchId = 'tanta' | 'tagamoa' | 'online'

export type Weekday = 'sat' | 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri'

export type BranchSchedule = {
  notionPageId: string
  branch: BranchId
  days: Weekday[]
  hours: string
}

export type OpenDate = {
  iso: string
  /** e.g. «الأحد ٢٩ نوفمبر» */
  label: string
  weekday: string
  dayMonth: string
}

export type Branch = {
  id: BranchId
  name: string
  term: string
  place: string
  address: string
  mapUrl: string | null
  photo: Picture
  daysLabel: string
  hours: string
  consultationFee: number | null
  openDates: OpenDate[]
}
