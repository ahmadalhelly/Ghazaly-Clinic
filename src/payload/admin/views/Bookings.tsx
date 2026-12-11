import { cookies } from 'next/headers'
import type { AdminViewServerProps } from 'payload'

import { addDays, clinicWeek, toCairoDate } from '@/lib/dates'
import { getBookingChoices, getClosures, getSchedules } from '@/lib/notion/queries'

import { can } from '../../access/permissions'
import { BOOKING_COLUMNS, BOOKING_COLUMNS_COOKIE, parseBookingColumns } from '../booking-columns'
import { BookingTable } from '../components/BookingTable'
import { ColumnPicker } from '../components/ColumnPicker'
import { decodeRules, filterFields } from '../booking-filters'
import { BookingDetails } from '../components/BookingDetails'
import { BookingEditor } from '../components/BookingEditor'
import { ManualBooking } from '../components/ManualBooking'
import { dataOf, fromNotion, loadMonthSheet } from '../data/notion'
import { formatMonth, SOURCE_LABEL, STATUS_LABEL, STATUS_TONE } from '../labels'
import { Icon } from '../shell/Icon'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Empty } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'
import { WeekCalendar } from './bookings/WeekCalendar'
import { bookingCells } from './bookings/cells'
import { EDITOR_OPTIONS, HORIZON_DAYS, MANUAL_SOURCES, NO_CHOICES, QUICK_FILTERS, STATUSES, listParam } from './bookings/options'
import { branchCalendars, clinicWeeks, weekPeriods } from './bookings/calendar'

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
  const weeks = clinicWeeks(thisWeek)
  // A week can cross into the neighbouring month, whose bookings live in that month's own sheet.
  const neighbours =
    isLatest && month
      ? [...new Set([weeks.prev.from, weeks.next.to].map((day) => day.slice(0, 7)))].filter(
          (key) => key !== month.key && months.some((item) => item.key === key),
        )
      : []
  const nearby = (await Promise.all(neighbours.map((key) => loadMonthSheet(req, key)))).flatMap((result) => dataOf(result)?.bookings ?? [])
  const selected = bookings?.find((booking) => booking.notionPageId === params.booking) ?? null
  const schedules = dataOf(loadedSchedules) ?? []
  const closures = dataOf(loadedClosures) ?? []
  const choices = month ? (dataOf(await fromNotion('booking choices', () => getBookingChoices(month.dataSourceId))) ?? NO_CHOICES) : NO_CHOICES
  const statusOptions = STATUSES.map((status) => ({ value: status, label: STATUS_LABEL[status], tone: STATUS_TONE[status] }))

  const range = { first: today, last: addDays(today, HORIZON_DAYS - 1) }
  const manualBranches = branchCalendars(schedules, closures, today)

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
  const cells = bookingCells({ canSeePhones, month: month?.key ?? '', statusOptions, linkTo: (id) => pageHref({ booking: id }) })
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
        <Card
          id="booking"
          title={<bdi>{selected.name || 'بدون اسم'}</bdi>}
          help="جميع بيانات الحجز كما هي في Notion، وأي تعديل هنا يُحفظ في Notion مباشرة."
        >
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
