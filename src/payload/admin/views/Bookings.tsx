import { cookies } from 'next/headers'
import type { AdminViewServerProps } from 'payload'
import type { ReactNode } from 'react'

import type { BranchId, BranchSchedule } from '@/domain/branch'
import type { Booking, BookingChoices, BookingSource, BookingStatus } from '@/domain/booking'
import type { Closure } from '@/domain/closure'
import { addDays, isClosed, openDates, toCairoDate, weekdayOf } from '@/lib/dates'
import { getBookingChoices, getClosures, getSchedules } from '@/lib/notion/queries'

import { can } from '../../access/permissions'
import { saveBookingColumns } from '../actions/bookings'
import { BOOKING_COLUMNS, BOOKING_COLUMNS_COOKIE, parseBookingColumns, type BookingColumn } from '../booking-columns'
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

type Filter = { key: string; label: string; matches: (booking: Booking) => boolean }

const FILTERS: Filter[] = [
  ...STATUSES.map((status) => ({ key: status, label: STATUS_LABEL[status], matches: (booking: Booking) => booking.status === status })),
  { key: 'attended', label: 'حضر', matches: (booking) => booking.attendance === 'attended' },
  { key: 'noShow', label: 'ماحضرش', matches: (booking) => booking.attendance === 'noShow' },
]
const BRANCHES: BranchId[] = ['tanta', 'tagamoa', 'online']
const MANUAL_SOURCES: BookingSource[] = ['callCenter', 'whatsapp', 'facebook', 'instagram', 'tiktok', 'messenger', 'website']
const HORIZON_DAYS = 21
const WEEK_DAYS = 7

const shortDay = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })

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

function ColumnPicker({ shown }: { shown: BookingColumn[] }) {
  return (
    <details className="gz-columns">
      <summary className="gz-btn gz-btn--ghost">
        <Icon name="grid" />
        الأعمدة
      </summary>
      <form action={saveBookingColumns} className="gz-columns__menu gz-glass">
        {BOOKING_COLUMNS.map((column) => (
          <label key={column.key} className="gz-columns__item">
            <input type="checkbox" className="gz-check" name="column" value={column.key} defaultChecked={shown.includes(column.key)} />
            {column.label}
          </label>
        ))}
        <div className="gz-actions">
          <button type="submit" className="gz-btn gz-btn--book gz-btn--sm">
            عرض
          </button>
          <button type="submit" name="reset" value="on" className="gz-btn gz-btn--ghost gz-btn--sm">
            الافتراضي
          </button>
        </div>
      </form>
    </details>
  )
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

export async function BookingsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'bookings')) return <Denied {...props} title="الحجوزات" />

  const admin = req.payload.config.routes.admin
  const today = toCairoDate(new Date())
  const params = props.searchParams ?? {}
  const filter = FILTERS.find((item) => item.key === params.status) ?? null
  const canSeePhones = can(req.user, 'patientData')
  const shown = parseBookingColumns((await cookies()).get(BOOKING_COLUMNS_COOKIE)?.value)
  const editing = params.edit === '1'

  const [loaded, calendar] = await Promise.all([
    loadMonthSheet(req, typeof params.month === 'string' ? params.month : null),
    fromNotion('bookings calendar', async () => ({ schedules: await getSchedules(), closures: await getClosures() })),
  ])
  const sheet = dataOf(loaded)
  const bookings = sheet?.bookings ?? null
  const months = sheet?.months ?? []
  const month = sheet?.month ?? null
  const isLatest = !month || month.key === months[0]?.key
  const showPast = !isLatest || params.show === 'all'
  const selected = bookings?.find((booking) => booking.notionPageId === params.booking) ?? null
  const { schedules, closures } = dataOf(calendar) ?? { schedules: [], closures: [] }
  const choices = month ? (dataOf(await fromNotion('booking choices', () => getBookingChoices(month.dataSourceId))) ?? NO_CHOICES) : NO_CHOICES
  const inRange = (bookings ?? []).filter((booking) => showPast || !booking.date || booking.date >= today)
  const visible = filter ? inRange.filter(filter.matches) : inRange
  const statusOptions = STATUSES.map((status) => ({ value: status, label: STATUS_LABEL[status], tone: STATUS_TONE[status] }))

  const manualBranches = BRANCHES.map((branch) => {
    const schedule = schedules.find((item) => item.branch === branch)
    const dates = schedule ? openDates(schedule, closures, today, HORIZON_DAYS) : []
    return {
      id: branch,
      label: BRANCH_LABEL[branch],
      dates: dates.map((date) => ({ value: date, label: shortDay.format(new Date(`${date}T12:00:00Z`)) })),
    }
  })

  const pageHref = (change: { status?: string | null; whole?: boolean; month?: string | null; booking?: string | null; edit?: boolean }) => {
    const query = new URLSearchParams()
    const monthKey = change.month === undefined ? month?.key : change.month
    if (monthKey && monthKey !== months[0]?.key) query.set('month', monthKey)
    const status = change.status === undefined ? filter?.key : change.status
    if (status) query.set('status', status)
    if (change.whole ?? (isLatest && showPast)) query.set('show', 'all')
    if (change.booking) query.set('booking', change.booking)
    if (change.booking && change.edit) query.set('edit', '1')
    const text = query.toString()
    return text ? `?${text}` : '?'
  }
  const chipHref = (key: string | null) => pageHref({ status: key })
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
              href={pageHref({ month: item.key, status: null, whole: false })}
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
        {isLatest && (
          <a className="gz-btn gz-btn--ghost" href={pageHref({ whole: !showPast })}>
            {showPast ? 'الجاية بس' : 'كل الشهر'}
          </a>
        )}
      </div>

      <nav className="gz-chips" aria-label="فلترة بالحالة">
        <a className="gz-chip" href={chipHref(null)} aria-current={filter === null || undefined}>
          الكل <span className="gz-n gz-num">{inRange.length}</span>
        </a>
        {FILTERS.map((item) => (
          <a key={item.key} className="gz-chip" href={chipHref(item.key)} aria-current={filter?.key === item.key || undefined}>
            {item.label} <span className="gz-n gz-num">{inRange.filter(item.matches).length}</span>
          </a>
        ))}
      </nav>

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

      <Card
        title={month ? `حجوزات ${formatMonth(month.key)}` : 'قائمة الحجوزات'}
        meta={showPast ? 'الشهر كاملًا' : 'من اليوم فصاعدًا'}
          help="اضغط على اسم المريض لعرض تفاصيل الحجز كاملة."
      >
        {!bookings ? (
          <Empty title="الحجوزات بتيجي من شيت الشهر في نوشن">
            <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/integrations`}>
              اربط نوشن
            </a>
          </Empty>
        ) : visible.length === 0 ? (
          <Empty title="مفيش حجوزات بالفلتر ده" />
        ) : (
          <div className="gz-table-wrap">
            <table className="gz-table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column.key}>{column.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((booking) => (
                  <tr key={booking.notionPageId}>
                    {columns.map((column) => (
                      <td key={column.key} className={column.className}>
                        {column.render(booking) ?? <span className="gz-muted">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="gz-desktop-only" title="تقويم الأسبوع" help="الأيام المخططة لا تتوفر فيها مواعيد، والأيام الحمراء مغلقة.">
        <WeekCalendar bookings={bookings ?? []} schedules={schedules} closures={closures} today={today} />
      </Card>
    </AdminPage>
  )
}
