import type { AdminViewServerProps } from 'payload'

import type { BranchId, Weekday } from '@/domain/branch'
import type { ProcedurePrice } from '@/domain/procedure'
import { toCairoDate } from '@/lib/dates'
import { getClosures, getProcedurePrices, getSchedules } from '@/lib/notion/queries'

import { can } from '../../access/permissions'
import { toggleClosure } from '../actions/schedule'
import { ClosureSheet } from '../components/ClosureSheet'
import { ScheduleCard } from '../components/ScheduleCard'
import { dataOf, fromNotion } from '../data/notion'
import { EditField } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { BRANCH_LABEL, formatDay, WEEKDAY_LABEL } from '../labels'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Empty, Pill } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'
import { Titled } from '../ui/Help'

const WEEKDAYS = (Object.keys(WEEKDAY_LABEL) as Weekday[]).map((id) => ({ id, label: WEEKDAY_LABEL[id] }))
const BRANCH_ORDER: BranchId[] = ['tanta', 'tagamoa', 'online']
const money = new Intl.NumberFormat('en-US')

function consultationFee(prices: ProcedurePrice[], branch: BranchId): string | null {
  const consultation = prices.find((price) => price.kind === 'consultation')
  const value = branch === 'tanta' ? consultation?.tantaPriceEgp : consultation?.cairoPriceEgp
  return typeof value === 'number' ? `${money.format(value)} ج` : null
}

export async function ScheduleView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'schedule')) return <Denied {...props} title="الفروع والمواعيد" />

  const admin = req.payload.config.routes.admin
  const today = toCairoDate(new Date())
  const [loaded, settings] = await Promise.all([
    fromNotion('schedule', async () => {
      const [schedules, closures, prices] = await Promise.all([getSchedules(), getClosures(), getProcedurePrices()])
      return { schedules, closures, prices }
    }),
    req.payload.findGlobal({ slug: 'booking-settings', depth: 0, req }),
  ])
  const data = dataOf(loaded)
  const schedules = [...(data?.schedules ?? [])].sort((a, b) => BRANCH_ORDER.indexOf(a.branch) - BRANCH_ORDER.indexOf(b.branch))
  const closures = (data?.closures ?? []).filter((closure) => closure.to >= today)

  return (
    <AdminPage {...props}>
      <Intro
        title="الفروع والمواعيد"
        help="تُحفظ المواعيد والإجازات في Notion مباشرة، ويظهر أي تعديل فورًا على الموقع وفي ردود نور على واتساب."
        source={loaded.state === 'ok' ? 'من نوشن مباشرة' : 'مستني ربط نوشن'}
      />

      {!data ? (
        <Card>
          <Empty title="الفروع والمواعيد بتيجي من جدول المواعيد في نوشن">
            <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/integrations`}>
              اربط نوشن
            </a>
          </Empty>
        </Card>
      ) : (
        <div className="gz-branch-cards">
          {schedules.map((schedule) => (
            <ScheduleCard
              key={schedule.notionPageId}
              pageId={schedule.notionPageId}
              title={BRANCH_LABEL[schedule.branch]}
              kind={schedule.branch === 'online' ? 'أونلاين' : 'عيادة'}
              online={schedule.branch === 'online'}
              days={schedule.days}
              hours={schedule.hours}
              weekdays={WEEKDAYS}
              fee={consultationFee(data.prices, schedule.branch)}
            />
          ))}
        </div>
      )}

      <EditScope>
        <div className="gz-grid">
          <Card
            id="closures"
            title="الإجازات والأيام المقفولة"
            help="الأيام المغلقة لا تظهر للحجز على الموقع."
            span={7}
            action={
              data && (
                <ClosureSheet
                  today={today}
                  openOnLoad={props.searchParams?.close === '1'}
                  branches={[{ value: 'all', label: 'كل الفروع' }, ...BRANCH_ORDER.map((branch) => ({ value: branch, label: BRANCH_LABEL[branch] }))]}
                />
              )
            }
          >
            {closures.length === 0 ? (
              <Empty title={data ? 'مفيش إجازات جاية' : 'الإجازات بتظهر هنا بعد ربط نوشن'} />
            ) : (
              <div className="gz-list">
                {closures.map((closure) => (
                  <div key={closure.notionPageId} className="gz-list-row">
                    <span className="gz-time-chip gz-num">
                      <b>{Number(closure.from.slice(8, 10))}</b>
                      <small>{Number(closure.from.slice(5, 7))}</small>
                    </span>
                    <span className="gz-grow">
                      <b>{closure.reason}</b>
                      <small>
                        {closure.branch === 'all' ? 'كل الفروع' : BRANCH_LABEL[closure.branch]} · {formatDay(closure.from)}
                        {closure.to !== closure.from && ` لحد ${formatDay(closure.to)}`}
                      </small>
                    </span>
                    <form action={toggleClosure}>
                      <input type="hidden" name="pageId" value={closure.notionPageId} />
                      <input type="hidden" name="isActive" value={String(!closure.isActive)} />
                      <button type="submit" className="gz-btn gz-btn--ghost gz-btn--sm" title={closure.isActive ? 'افتح اليوم تاني' : 'اقفله تاني'}>
                        {closure.isActive ? 'افتحه' : 'اقفله'}
                      </button>
                    </form>
                    <Pill tone={closure.isActive ? 'danger' : 'neutral'}>{closure.isActive ? 'مقفول' : 'متلغي'}</Pill>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="قواعد أقرب ميعاد" span={5}>
            <div className="gz-fields">
              <EditField
                slug="booking-settings"
                path="horizonDays"
                kind="number"
                label="يظهر لحد كام يوم قدام"
                value={settings.horizonDays}
                min={1}
                max={90}
              />
              <EditField
                slug="booking-settings"
                path="sameDayCutoffHours"
                kind="number"
                label="آخر حجز لنفس اليوم قبلها بـ (ساعة)"
                value={settings.sameDayCutoffHours}
                min={0}
                max={24}
              />
            </div>
            <div className="gz-toggle-row">
              <span>
                <Titled help="عند إلغاء حجز في يوم مكتمل، يُرسل عرض الموعد على واتساب لأول اسم في قائمة الانتظار.">
                  <b>قائمة انتظار للأيام المكتملة</b>
                </Titled>
              </span>
              <Pill tone="info">المرحلة 2</Pill>
            </div>
          </Card>
        </div>
      </EditScope>
    </AdminPage>
  )
}
