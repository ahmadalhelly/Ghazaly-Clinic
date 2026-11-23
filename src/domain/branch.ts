export type BranchId = 'tanta' | 'tagamoa' | 'online'

export type Weekday = 'sat' | 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri'

export type BranchSchedule = {
  notionPageId: string
  branch: BranchId
  days: Weekday[]
  hours: string
}
