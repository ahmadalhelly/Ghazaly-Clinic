import { cookies } from 'next/headers'
import type { AdminViewServerProps } from 'payload'
import type { ReactNode } from 'react'

import type { BranchId, BranchSchedule } from '@/domain/branch'
import type { Booking, BookingChoices, BookingSource, BookingStatus } from '@/domain/booking'
import type { Closure } from '@/domain/closure'
import { addDays, clinicWeek, isClosed, openDates, toCairoDate, weekdayOf } from '@/lib/dates'
import { getBookingChoices, getClosures, getSchedules } from '@/lib/notion/queries'

import { can } from '../../access/permissions'
import { BOOKING_COLUMNS, BOOKING_COLUMNS_COOKIE, parseBookingColumns, type BookingColumn } from '../booking-columns'
import { BookingTable, type BookingPeriod, type PeriodKey } from '../components/BookingTable'
import { ColumnPicker } from '../components/ColumnPicker'
import { decodeRules, filterFields } from '../booking-filters'
import { BookingDetails } from '../components/BookingDetails'
import { BookingEditor, type EditorOptions } from '../components/BookingEditor'
import { BookingStatusSelect } from '../components/BookingStatusSelect'
import { ManualBooking } from '../components/ManualBooking'
import { dataOf, fromNotion, loadMonthSheet } from '../data/notion'
import {
  ATTENDANCE_LABEL,
  BRANCH_LABEL,
  FOLLOW_UP_LABEL,
  formatDateTime,
  formatDay,
  formatMonth,
  OUTCOME_LABEL,
  PAYMENT_LABEL,
  SOURCE_LABEL,
  STATUS_LABEL,
  STATUS_TONE,
  WEEKDAY_LABEL,
} from '../labels'
import { Icon } from '../shell/Icon'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Avatar, Empty, Tag } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

const STATUSES = Object.keys(STATUS_LABEL) as BookingStatus[]

const QUICK_FILTERS = [
  ...STATUSES.map((status) => ({ key: status, label: STATUS_LABEL[status] })),
  { key: 'attended', label: 'حضر' },
  { key: 'noShow', label: 'ماحضرش' },
]

const listParam = (value: string | string[] | undefined): string[] => (Array.isArray(value) ? value : value ? [value] : [])
const BRANCHES: BranchId[] = ['tanta', 'tagamoa', 'online']
const MANUAL_SOURCES: BookingSource[] = ['callCenter', 'whatsapp', 'facebook', 'instagram', 'tiktok', 'messenger', 'website']
const HORIZON_DAYS = 60
const WEEK_DAYS = 7

const NO_CHOICES: BookingChoices = { days: [], countries: [], caseTypes: [], procedures: [] }

const money = new Intl.NumberFormat('ar-EG-u-nu-latn', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 })

const optionsOf = <T extends string>(labels: Record<T, string>, unknownLabel = 'غير محدد') =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] || unknownLabel }))

const EDITOR_OPTIONS: EditorOptions = {
  statuses: optionsOf(STATUS_LABEL),
  attendance: optionsOf(ATTENDANCE_LABEL),
  outcomes: optionsOf(OUTCOME_LABEL),
  followUps: optionsOf(FOLLOW_UP_LABEL),
  sources: optionsOf(SOURCE_LABEL),
  payments: optionsOf(PAYMENT_LABEL),
  modes: [
    { value: 'clinic', label: 'في العيادة' },
    { value: 'online', label: 'أونلاين' },
  ],
}

function maskPhone(phone: string): string {
  return phone.length > 4 ? `${phone.slice(0, 3)}•••${phone.slice(-3)}` : '•••'
}

function WeekCalendar({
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

const PERIOD_NAMES: Record<Exclude<PeriodKey, 'month'>, { button: string; title: string }> = {
  prev: { button: 'الأسبوع الماضي', title: 'حجوزات الأسبوع الماضي' },
  week: { button: 'الأسبوع الحالي', title: 'حجوزات الأسبوع الحالي' },
  next: { button: 'الأسبوع القادم', title: 'حجوزات الأسبوع القادم' },
}

function weekPeriods(weeks: Record<Exclude<PeriodKey, 'month'>, { from: string; to: string }>): BookingPeriod[] {
  return (['prev', 'week', 'next'] as const).map((key) => ({
    key,
    ...PERIOD_NAMES[key],
    ...weeks[key],
    meta: `من ${formatDay(weeks[key].from)} إلى ${formatDay(weeks[key].to)}`,
  }))
}

export async function BookingsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'bookings')) return <Denied {...props} title="الحجوزات" />

  const admin = req.payload.config.routes.admin
  const today = toCairoDate(new Date())
  const params = props.searchParams ?? {}
  const canSeePhones = can(req.user, 'patientData')
  const shown = parseBookingColumns((await cookies()).get(BOOKING_COLUMNS_COOKIE)?.value)
  const editing = params.edit === '1'

  const [loaded, loadedSchedules, loadedClosures] = await Promise.all([
    loadMonthSheet(req, typeof params.month === 'string' ? params.month : null),
    fromNotion('bookings schedules', getSchedules),
    fromNotion('bookings closures', getClosures),
  ])
  const sheet = dataOf(loaded)
  const bookings = sheet?.bookings ?? null
  const months = sheet?.months ?? []
  const month = sheet?.month ?? null
  const isLatest = !month || month.key === months[0]?.key
  const wholeMonth = !isLatest || params.show === 'all'
  const thisWeek = clinicWeek(today)
  const weeks = {
    prev: { from: addDays(thisWeek.from, -7), to: addDays(thisWeek.to, -7) },
    week: thisWeek,
    next: { from: addDays(thisWeek.from, 7), to: addDays(thisWeek.to, 7) },
  }
  // A week can cross into the neighbouring month, whose bookings live in that month's own sheet.
  const neighbours = isLatest && month ? [...new Set([weeks.prev.from, weeks.next.to].map((day) => day.slice(0, 7)))].filter((key) => key !== month.key && months.some((item) => item.key === key)) : []
  const nearby = (await Promise.all(neighbours.map((key) => loadMonthSheet(req, key)))).flatMap((result) => dataOf(result)?.bookings ?? [])
  const selected = bookings?.find((booking) => booking.notionPageId === params.booking) ?? null
  const schedules = dataOf(loadedSchedules) ?? []
  const closures = dataOf(loadedClosures) ?? []
  const choices = month ? (dataOf(await fromNotion('booking choices', () => getBookingChoices(month.dataSourceId))) ?? NO_CHOICES) : NO_CHOICES
  const statusOptions = STATUSES.map((status) => ({ value: status, label: STATUS_LABEL[status], tone: STATUS_TONE[status] }))

  const range = { first: today, last: addDays(today, HORIZON_DAYS - 1) }
  const manualBranches = BRANCHES.map((branch) => {
    const schedule = schedules.find((item) => item.branch === branch)
    const horizon = Array.from({ length: HORIZON_DAYS }, (_, index) => addDays(today, index))
    const closed = Object.fromEntries(
      horizon.flatMap((day) => {
        const closure = closures.find((item) => item.isActive && (item.branch === 'all' || item.branch === branch) && item.from <= day && day <= item.to)
        return closure && schedule?.days.includes(weekdayOf(day)) ? [[day, closure.reason]] : []
      }),
    )
    return { id: branch, label: BRANCH_LABEL[branch], open: schedule ? openDates(schedule, closures, today, HORIZON_DAYS) : [], closed }
  })

  const pageHref = (change: { whole?: boolean; month?: string | null; booking?: string | null; edit?: boolean }) => {
    const query = new URLSearchParams()
    const monthKey = change.month === undefined ? month?.key : change.month
    if (monthKey && monthKey !== months[0]?.key) query.set('month', monthKey)
    if (change.whole ?? (isLatest && wholeMonth)) query.set('show', 'all')
    if (change.booking) query.set('booking', change.booking)
    if (change.booking && change.edit) query.set('edit', '1')
    const text = query.toString()
    return text ? `?${text}` : '?'
  }
  const cells: Record<BookingColumn, { className?: string; render: (booking: Booking) => ReactNode }> = {
    date: { className: 'gz-num', render: (booking) => (booking.date ? formatDay(booking.date) : null) },
    patient: {
      render: (booking) => (
        <div className="gz-who">
          <Avatar name={booking.name} />
          <div>
            <a className="gz-who__link" href={`${pageHref({ booking: booking.notionPageId })}#booking`}>
              <b>
                <bdi>{booking.name || 'بدون اسم'}</bdi>
              </b>
            </a>
            <small className="gz-ltr">{canSeePhones ? booking.phone : maskPhone(booking.phone)}</small>
          </div>
        </div>
      ),
    },
    day: { render: (booking) => booking.dayLabel ?? (booking.branch ? BRANCH_LABEL[booking.branch] : null) },
    mode: { render: (booking) => (booking.mode === 'online' ? 'أونلاين' : booking.mode === 'clinic' ? 'في العيادة' : null) },
    caseType: { render: (booking) => booking.caseType },
    procedure: { render: (booking) => booking.procedure },
    source: { render: (booking) => (booking.source === 'unknown' ? null : <Tag>{SOURCE_LABEL[booking.source]}</Tag>) },
    country: { render: (booking) => booking.country },
    status: {
      render: (booking) => (
        <BookingStatusSelect bookingId={booking.notionPageId} month={month?.key ?? ''} status={booking.status} options={statusOptions} />
      ),
    },
    attendance: { render: (booking) => ATTENDANCE_LABEL[booking.attendance] || null },
    outcome: { render: (booking) => OUTCOME_LABEL[booking.outcome] || null },
    followUp: { render: (booking) => FOLLOW_UP_LABEL[booking.followUp] || null },
    payment: { render: (booking) => PAYMENT_LABEL[booking.payment] || null },
    amount: { className: 'gz-num', render: (booking) => (booking.transferAmount === null ? null : money.format(booking.transferAmount)) },
    notes: { className: 'gz-cell-notes', render: (booking) => booking.notes || null },
    registeredBy: { render: (booking) => booking.registeredBy },
    followedBy: { render: (booking) => booking.lastEditedBy },
    createdAt: { className: 'gz-num', render: (booking) => formatDateTime(booking.createdAt) },
  }
  const columns = BOOKING_COLUMNS.filter((column) => shown.includes(column.key)).map((column) => ({ ...column, ...cells[column.key] }))
  const exportHref = month ? `/api/exports/bookings?month=${encodeURIComponent(month.key)}` : '/api/exports/bookings'

  return (
    <AdminPage {...props}>
      <Intro
        title="الحجوزات"
        help="جميع الحجوزات من الموقع ونور والهاتف في مكان واحد. تغيير الحالة يُحفظ في Notion ويرسل للمريض رسالة واتساب وفق القالب المحدد."
        source={loaded.state === 'ok' ? 'من نوشن مباشرة · آخر شهر بيتسحب لوحده' : 'مستني ربط نوشن'}
      />

      {months.length > 1 && (
        <nav className="gz-chips" aria-label="شهور الحجز">
          {months.map((item) => (
            <a
              key={item.key}
              className="gz-chip"
              href={pageHref({ month: item.key, whole: false })}
              aria-current={item.key === month?.key || undefined}
            >
              {formatMonth(item.key)}
            </a>
          ))}
        </nav>
      )}

      <div className="gz-actions">
        <ManualBooking
          branches={manualBranches}
          sources={MANUAL_SOURCES.map((source) => ({ value: source, label: SOURCE_LABEL[source] }))}
          payments={EDITOR_OPTIONS.payments}
          choices={choices}
          range={range}
          scheduleError={loadedSchedules.state === 'error'}
          openOnLoad={props.searchParams?.new === '1'}
          connected={Boolean(bookings)}
          integrationsHref={`${admin}/integrations`}
        />
        {canSeePhones && (
          <a className="gz-btn gz-btn--ghost" href={bookings ? exportHref : `${admin}/integrations`} download={bookings ? true : undefined}>
            <Icon name="download" />
            تصدير Excel
          </a>
        )}
        <ColumnPicker shown={shown} />
      </div>

      {selected && (
        <Card id="booking" title={<bdi>{selected.name || 'بدون اسم'}</bdi>} help="جميع بيانات الحجز كما هي في Notion، وأي تعديل هنا يُحفظ في Notion مباشرة.">
          {editing ? (
            <BookingEditor
              booking={selected}
              month={month?.key ?? ''}
              choices={choices}
              options={EDITOR_OPTIONS}
              showPhone={canSeePhones}
              doneHref={`${pageHref({ booking: selected.notionPageId })}#booking`}
            />
          ) : (
            <BookingDetails
              booking={selected}
              showPhone={canSeePhones}
              closeHref={pageHref({})}
              editHref={`${pageHref({ booking: selected.notionPageId, edit: true })}#booking`}
            />
          )}
        </Card>
      )}

      <Card title={bookings ? undefined : 'قائمة الحجوزات'}>
        {!bookings ? (
          <Empty title="الحجوزات بتيجي من شيت الشهر في نوشن">
            <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/integrations`}>
              اربط نوشن
            </a>
          </Empty>
        ) : (
          <BookingTable
            bookings={[...bookings, ...nearby].map((booking) => ({
              ...booking,
              phone: canSeePhones ? booking.phone : '',
              transferProofs: canSeePhones ? booking.transferProofs.map(() => ({ name: '', url: '' })) : [],
            }))}
            heads={columns.map(({ key, label }) => ({ key, label }))}
            cells={Object.fromEntries(
              [...bookings, ...nearby].map((booking) => [
                booking.notionPageId,
                columns.map((column) => (
                  <td key={column.key} className={column.className}>
                    {column.render(booking) ?? <span className="gz-muted">—</span>}
                  </td>
                )),
              ]),
            )}
            fields={filterFields(canSeePhones)}
            quick={QUICK_FILTERS}
            monthTitle={month ? `حجوزات ${formatMonth(month.key)}` : 'قائمة الحجوزات'}
            monthIds={bookings.map((booking) => booking.notionPageId)}
            periods={isLatest ? weekPeriods(weeks) : []}
            initial={{
              period: wholeMonth ? 'month' : params.show === 'prev' || params.show === 'next' ? params.show : 'week',
              quick: QUICK_FILTERS.some((item) => item.key === params.status) ? String(params.status) : null,
              rules: decodeRules(listParam(params.f), canSeePhones),
              match: params.match === 'any' ? 'any' : 'all',
              search: typeof params.q === 'string' ? params.q.slice(0, 80) : '',
            }}
          />
        )}
      </Card>

      <Card className="gz-desktop-only" title="تقويم الأسبوع" help="الأيام المخططة لا تتوفر فيها مواعيد، والأيام الحمراء مغلقة.">
        <WeekCalendar bookings={bookings ?? []} schedules={schedules} closures={closures} today={today} />
      </Card>
    </AdminPage>
  )
}
