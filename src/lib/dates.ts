import type { BranchId, BranchSchedule, Weekday } from '@/domain/branch'
import type { Closure } from '@/domain/closure'

export const CLINIC_TIME_ZONE = 'Africa/Cairo'

const WEEKDAYS: Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

const isoFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: CLINIC_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' })

export function toCairoDate(instant: Date): string {
  return isoFormatter.format(instant)
}

const clockFormatter = new Intl.DateTimeFormat('en-US', { timeZone: CLINIC_TIME_ZONE, timeZoneName: 'longOffset' })

function cairoOffset(instant: Date): string {
  return clockFormatter.format(instant).match(/GMT([+-]\d{2}:\d{2})/)?.[1] ?? '+02:00'
}

// The offset is read at the resulting instant, so summer time is right even when it starts or ends before that day.
export function cairoInstant(isoDate: string, time: string): Date {
  const guess = new Date(`${isoDate}T${time}:00+02:00`)
  return new Date(`${isoDate}T${time}:00${cairoOffset(guess)}`)
}

// Dates are plain YYYY-MM-DD strings in clinic time; arithmetic happens at UTC noon so DST never shifts the day.
function atNoon(isoDate: string): Date {
  return new Date(`${isoDate}T12:00:00Z`)
}

export function addDays(isoDate: string, days: number): string {
  const date = atNoon(isoDate)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

// The clinic's week runs Saturday to Friday.
export function weekAround(isoDate: string): { from: string; to: string } {
  const from = addDays(isoDate, -((atNoon(isoDate).getUTCDay() + 1) % 7))
  return { from, to: addDays(from, 6) }
}

// Friday is the day off, so on a Friday the week ahead is the one being worked.
export function clinicWeek(today: string): { from: string; to: string } {
  return weekAround(weekdayOf(today) === 'fri' ? addDays(today, 1) : today)
}

export function weekdayOf(isoDate: string): Weekday {
  return WEEKDAYS[atNoon(isoDate).getUTCDay()] ?? 'sun'
}

export function isClosed(isoDate: string, branch: BranchId, closures: Closure[]): boolean {
  return closures.some(
    (closure) => closure.isActive && (closure.branch === 'all' || closure.branch === branch) && closure.from <= isoDate && isoDate <= closure.to,
  )
}

export function openDates(schedule: BranchSchedule, closures: Closure[], from: string, horizonDays: number): string[] {
  const dates: string[] = []
  for (let offset = 0; offset < horizonDays; offset++) {
    const date = addDays(from, offset)
    if (schedule.days.includes(weekdayOf(date)) && !isClosed(date, schedule.branch, closures)) dates.push(date)
  }
  return dates
}
