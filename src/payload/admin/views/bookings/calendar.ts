import type { BranchSchedule } from '@/domain/branch'
import type { Closure } from '@/domain/closure'
import { addDays, openDates, weekdayOf } from '@/lib/dates'

import { type BookingPeriod, type PeriodKey } from '../../components/BookingTable'
import { BRANCH_LABEL, formatDay } from '../../labels'
import { BRANCHES, HORIZON_DAYS } from './options'

const PERIOD_NAMES: Record<Exclude<PeriodKey, 'month'>, { button: string; title: string }> = {
  prev: { button: 'الأسبوع الماضي', title: 'حجوزات الأسبوع الماضي' },
  week: { button: 'الأسبوع الحالي', title: 'حجوزات الأسبوع الحالي' },
  next: { button: 'الأسبوع القادم', title: 'حجوزات الأسبوع القادم' },
}

export function weekPeriods(weeks: Record<Exclude<PeriodKey, 'month'>, { from: string; to: string }>): BookingPeriod[] {
  return (['prev', 'week', 'next'] as const).map((key) => ({
    key,
    ...PERIOD_NAMES[key],
    ...weeks[key],
    meta: `من ${formatDay(weeks[key].from)} إلى ${formatDay(weeks[key].to)}`,
  }))
}

export function branchCalendars(schedules: BranchSchedule[], closures: Closure[], today: string) {
  return BRANCHES.map((branch) => {
    const schedule = schedules.find((item) => item.branch === branch)
    const horizon = Array.from({ length: HORIZON_DAYS }, (_, index) => addDays(today, index))
    const closed = Object.fromEntries(
      horizon.flatMap((day) => {
        const closure = closures.find(
          (item) => item.isActive && (item.branch === 'all' || item.branch === branch) && item.from <= day && day <= item.to,
        )
        return closure && schedule?.days.includes(weekdayOf(day)) ? [[day, closure.reason]] : []
      }),
    )
    return { id: branch, label: BRANCH_LABEL[branch], open: schedule ? openDates(schedule, closures, today, HORIZON_DAYS) : [], closed }
  })
}

export function clinicWeeks(thisWeek: { from: string; to: string }): Record<Exclude<PeriodKey, 'month'>, { from: string; to: string }> {
  return {
    prev: { from: addDays(thisWeek.from, -7), to: addDays(thisWeek.to, -7) },
    week: thisWeek,
    next: { from: addDays(thisWeek.from, 7), to: addDays(thisWeek.to, 7) },
  }
}
