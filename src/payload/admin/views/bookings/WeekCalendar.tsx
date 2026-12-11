import type { BranchSchedule } from '@/domain/branch'
import type { Booking } from '@/domain/booking'
import type { Closure } from '@/domain/closure'
import { addDays, isClosed, weekdayOf } from '@/lib/dates'

import { BRANCH_LABEL, WEEKDAY_LABEL } from '../../labels'
import { BRANCHES } from './options'

const WEEK_DAYS = 7
export function WeekCalendar({
  bookings,
  schedules,
  closures,
  today,
}: {
  bookings: Booking[]
  schedules: BranchSchedule[]
  closures: Closure[]
  today: string
}) {
  const days = Array.from({ length: WEEK_DAYS }, (_, index) => addDays(today, index))
  return (
    <div className="gz-table-wrap">
      <div className="gz-week">
        <div className="gz-week__hd" />
        {days.map((day) => (
          <div key={day} className="gz-week__hd">
            {WEEKDAY_LABEL[weekdayOf(day)]}
            <b className="gz-num">{Number(day.slice(8, 10))}</b>
          </div>
        ))}
        {BRANCHES.map((branch) => (
          <div key={branch} style={{ display: 'contents' }}>
            <div className="gz-week__row">{BRANCH_LABEL[branch]}</div>
            {days.map((day) => {
              const works = schedules.some((schedule) => schedule.branch === branch && schedule.days.includes(weekdayOf(day)))
              const state = isClosed(day, branch, closures) ? 'closed' : works ? undefined : 'off'
              return (
                <div key={day} data-state={state}>
                  {bookings
                    .filter((booking) => booking.date === day && booking.branch === branch && booking.status !== 'cancelled')
                    .map((booking) => (
                      <span key={booking.notionPageId} className="gz-slot" data-online={branch === 'online' || undefined}>
                        {booking.name || 'بدون اسم'}
                      </span>
                    ))}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
