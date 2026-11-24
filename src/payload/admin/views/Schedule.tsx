import type { AdminViewServerProps } from 'payload'

import type { BranchSchedule, Weekday } from '@/domain/branch'
import type { Closure } from '@/domain/closure'
import { logger } from '@/lib/logger'
import { getClosures, getSchedules } from '@/lib/notion/queries'

import { can } from '../../access/permissions'
import { addClosure, saveSchedule, toggleClosure } from '../actions/schedule'
import { BRANCH_LABEL, formatDay, WEEKDAY_LABEL } from '../labels'
import { AdminPage, NotionUnavailable } from './AdminPage'

const WEEKDAYS = Object.keys(WEEKDAY_LABEL) as Weekday[]

async function load(): Promise<{ schedules: BranchSchedule[]; closures: Closure[] } | null> {
  try {
    const [schedules, closures] = await Promise.all([getSchedules(), getClosures()])
    return { schedules, closures }
  } catch (error) {
    logger.error('schedule: notion query failed', { error: String(error) })
    return null
  }
}

export async function ScheduleView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'schedule')) return <AdminPage {...props} title="المواعيد والإجازات"><p className="gz-notice">الصفحة دي محتاجة صلاحية المواعيد.</p></AdminPage>

  const data = await load()

  return (
    <AdminPage {...props} title="المواعيد والإجازات" lead="نفس جداول نوشن اللي نور بترد منها. التعديل بيظهر على الموقع وفي ردود نور خلال دقيقة.">
      {data === null ? (
        <NotionUnavailable />
      ) : (
        <>
          <div className="gz-grid">
            {data.schedules.map((schedule) => (
              <form key={schedule.notionPageId} action={saveSchedule} className="gz-card">
                <h2>{BRANCH_LABEL[schedule.branch]}</h2>
                <input type="hidden" name="pageId" value={schedule.notionPageId} />
                <fieldset className="gz-days">
                  <legend className="gz-muted">الأيام</legend>
                  {WEEKDAYS.map((day) => (
                    <label key={day}>
                      <input type="checkbox" name="days" value={day} defaultChecked={schedule.days.includes(day)} />
                      {WEEKDAY_LABEL[day]}
                    </label>
                  ))}
                </fieldset>
                <div className="gz-form">
                  <label>
                    التوقيت
                    <input name="hours" defaultValue={schedule.hours} required minLength={3} maxLength={80} />
                  </label>
                  <button className="gz-button" type="submit">حفظ</button>
                </div>
              </form>
            ))}
          </div>

          <section className="gz-card">
            <h2>الإجازات</h2>
            <form action={addClosure} className="gz-form">
              <label>
                السبب
                <input name="reason" required minLength={2} maxLength={120} />
              </label>
              <label>
                من
                <input type="date" name="from" required />
              </label>
              <label>
                إلى
                <input type="date" name="to" />
              </label>
              <label>
                الفرع
                <select name="branch" defaultValue="all">
                  <option value="all">كل الفروع</option>
                  <option value="tanta">{BRANCH_LABEL.tanta}</option>
                  <option value="tagamoa">{BRANCH_LABEL.tagamoa}</option>
                  <option value="online">{BRANCH_LABEL.online}</option>
                </select>
              </label>
              <button className="gz-button" type="submit">إضافة إجازة</button>
            </form>
            <ul className="gz-list">
              {data.closures.map((closure) => (
                <li key={closure.notionPageId} className="gz-row">
                  <div>
                    <strong>{closure.reason}</strong>
                    <div className="gz-muted">
                      {formatDay(closure.from)}
                      {closure.to !== closure.from && ` ← ${formatDay(closure.to)}`}
                      {` · ${closure.branch === 'all' ? 'كل الفروع' : BRANCH_LABEL[closure.branch]}`}
                    </div>
                  </div>
                  <form action={toggleClosure}>
                    <input type="hidden" name="pageId" value={closure.notionPageId} />
                    <input type="hidden" name="isActive" value={String(!closure.isActive)} />
                    <button className="gz-button" data-variant="ghost" type="submit">
                      {closure.isActive ? 'إلغاء التفعيل' : 'تفعيل'}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </AdminPage>
  )
}
