import type { Weekday } from '@/domain/branch'
import { CLINIC_TIME_ZONE } from '@/lib/dates'

const WEEKDAY_NAMES: Record<Weekday, string> = {
  sat: 'السبت',
  sun: 'الأحد',
  mon: 'الإثنين',
  tue: 'الثلاثاء',
  wed: 'الأربعاء',
  thu: 'الخميس',
  fri: 'الجمعة',
}

const WEEK_ORDER: Weekday[] = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri']

export function daysLabel(days: Weekday[]): string {
  const names = WEEK_ORDER.filter((day) => days.includes(day)).map((day) => WEEKDAY_NAMES[day])
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join('، ')} و${names.at(-1)}`
}

// Notion keeps hours the way the clinic writes them to patients ("من 3 مساءً حتى 6 مساءً");
// the site shows the shorter form from the design ("3 إلى 6 مساءً").
export function shortHours(hours: string): string {
  const text = hours.trim().replace(/\s+/g, ' ')
  const range = text.match(/^من (\d{1,2}) (صباحاً|مساءً) (?:حتى|إلى|لـ) (\d{1,2}) (صباحاً|مساءً)$/)
  if (range) return range[2] === range[4] ? `${range[1]} إلى ${range[3]} ${range[4]}` : `${range[1]} ${range[2]} إلى ${range[3]} ${range[4]}`
  const after = text.match(/^بعد (?:الساعة )?(\d{1,2}) (صباحاً|مساءً)$/)
  if (after) return `بعد ${after[1]} ${after[2]}`
  return text
}

const formatter = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('ar-EG', { timeZone: CLINIC_TIME_ZONE, ...options })
const fullDate = formatter({ weekday: 'long', day: 'numeric', month: 'long' })
const weekdayOnly = formatter({ weekday: 'long' })
const dayMonth = formatter({ day: 'numeric', month: 'long' })

export function describeDate(iso: string) {
  const date = new Date(`${iso}T12:00:00Z`)
  return { iso, label: fullDate.format(date), weekday: weekdayOnly.format(date), dayMonth: dayMonth.format(date) }
}

export function formatFee(fee: number | null): string {
  return fee === null ? '' : `${fee.toLocaleString('en-US')} جنيه`
}
