import type { AdminViewServerProps } from 'payload'

import type { Attendance, Booking, BookingSource, OperationOutcome } from '@/domain/booking'
import { toCairoDate } from '@/lib/dates'
import type { BookingDraft } from '@/payload-types'

import { can } from '../../access/permissions'
import { LeadBoard, type BoardLead, type BoardStage } from '../components/LeadBoard'
import { LEAD_STAGES, stageOf } from '../data/lead-stages'
import { dataOf, loadMonthBookings } from '../data/notion'
import { EditField, EditToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { BRANCH_LABEL, formatDateTime, formatDay, SOURCE_LABEL, STATUS_LABEL, STATUS_TONE } from '../labels'
import { Icon } from '../shell/Icon'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Avatar, Empty, Pill, Tag, type Tone } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

type SourceFilter = { value: string; label: string; sources: BookingSource[]; utm: RegExp | null }

const SOURCE_FILTERS: SourceFilter[] = [
  { value: 'meta', label: 'Meta Ads', sources: ['facebook', 'instagram', 'messenger'], utm: /facebook|instagram|meta|fb|ig/i },
  { value: 'noor', label: 'نور', sources: ['whatsapp'], utm: /noor|whatsapp/i },
  { value: 'google', label: 'بحث جوجل', sources: [], utm: /google/i },
  { value: 'tiktok', label: 'TikTok', sources: ['tiktok'], utm: /tiktok/i },
  { value: 'referral', label: 'إحالة', sources: [], utm: /referral|refer/i },
  { value: 'website', label: 'الموقع', sources: ['website'], utm: null },
  { value: 'calls', label: 'التليفون', sources: ['callCenter'], utm: null },
]

const ATTENDANCE: Record<Attendance, { label: string; tone: Tone } | null> = {
  attended: { label: 'حضر', tone: 'ok' },
  noShow: { label: 'ماحضرش', tone: 'danger' },
  postponed: { label: 'اتأجل', tone: 'warn' },
  unknown: null,
}

const OUTCOME: Record<OperationOutcome, { label: string; tone: Tone } | null> = {
  done: { label: 'اتعملت', tone: 'ok' },
  preparing: { label: 'تحت التجهيز', tone: 'gold' },
  hesitant: { label: 'متردد', tone: 'warn' },
  cancelled: { label: 'اتلغت', tone: 'neutral' },
  unknown: null,
}

type DraftStatus = NonNullable<BookingDraft['status']>

const DRAFT_STATUS: Record<DraftStatus, { label: string; tone: Tone }> = {
  open: { label: 'مستني رد', tone: 'warn' },
  contacted: { label: 'اتكلمنا', tone: 'info' },
  booked: { label: 'حجز', tone: 'ok' },
  dismissed: { label: 'مش مهتم', tone: 'neutral' },
}

const WAITING_MINUTES = 60
const relative = new Intl.RelativeTimeFormat('ar-EG-u-nu-latn', { numeric: 'auto' })

function ago(instant: string, now: number): string {
  const minutes = Math.round((Date.parse(instant) - now) / 60_000)
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relative.format(hours, 'hour')
  return relative.format(Math.round(hours / 24), 'day')
}

function draftSource(draft: BookingDraft): string {
  return draft.utm?.source || 'الموقع'
}

function whatsappLink(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  return `https://wa.me/${digits.startsWith('0') ? `2${digits}` : digits}`
}

function profileHref(key: string, filter: SourceFilter | null): string {
  const params = new URLSearchParams({ lead: key })
  if (filter) params.set('source', filter.value)
  return `?${params.toString()}#profile`
}

function BookingProfile({ booking }: { booking: Booking }) {
  const attendance = ATTENDANCE[booking.attendance]
  const outcome = OUTCOME[booking.outcome]
  return (
    <div className="gz-list">
      <div className="gz-list-row">
        <span className="gz-grow">
          <b>جه من {SOURCE_LABEL[booking.source]}</b>
          <small>{formatDateTime(booking.createdAt)}</small>
        </span>
        <Tag>المصدر</Tag>
      </div>
      <div className="gz-list-row">
        <span className="gz-grow">
          <b>
            {booking.mode === 'online' ? 'كشف أونلاين' : `كشف ${booking.branch ? BRANCH_LABEL[booking.branch] : ''}`}
            {booking.date && ` · ${formatDay(booking.date)}`}
          </b>
          <small>{booking.caseType ?? 'كشف'}</small>
        </span>
        <Pill tone={STATUS_TONE[booking.status]}>{STATUS_LABEL[booking.status]}</Pill>
      </div>
      {attendance && (
        <div className="gz-list-row">
          <span className="gz-grow">
            <b>الحضور</b>
            <small>من خانة «حضر الفحص؟»</small>
          </span>
          <Pill tone={attendance.tone}>{attendance.label}</Pill>
        </div>
      )}
      {outcome && (
        <div className="gz-list-row">
          <span className="gz-grow">
            <b>العملية</b>
            <small>من خانة «تمت العملية؟»</small>
          </span>
          <Pill tone={outcome.tone}>{outcome.label}</Pill>
        </div>
      )}
      {booking.notes && (
        <div className="gz-list-row">
          <span className="gz-grow">
            <b>ملاحظات</b>
            <small>{booking.notes}</small>
          </span>
        </div>
      )}
    </div>
  )
}

function DraftProfile({ draft }: { draft: BookingDraft }) {
  const status = DRAFT_STATUS[draft.status ?? 'open']
  return (
    <div className="gz-list">
      <div className="gz-list-row">
        <span className="gz-grow">
          <b>بدأ الحجز من الموقع{draft.utm?.campaign && ` · حملة «${draft.utm.campaign}»`}</b>
          <small>
            {draftSource(draft)} · {formatDateTime(draft.createdAt)}
          </small>
        </span>
        <Tag>المصدر</Tag>
      </div>
      <div className="gz-list-row">
        <span className="gz-grow">
          <b>{[draft.procedure || 'كشف', draft.branch && BRANCH_LABEL[draft.branch]].filter(Boolean).join(' · ')}</b>
          <small className="gz-ltr">{draft.phone}</small>
        </span>
        <Pill tone={status.tone}>{status.label}</Pill>
      </div>
      {draft.contactedAt && (
        <div className="gz-list-row">
          <span className="gz-grow">
            <b>اتكلمنا معاه</b>
            <small>{formatDateTime(draft.contactedAt)}</small>
          </span>
          <Pill tone="info">تواصل</Pill>
        </div>
      )}
      <div className="gz-list-row">
        <span className="gz-grow">
          <b>كلّمه على واتساب</b>
          <small>يُرسل الرد من رقمك وليس من نور</small>
        </span>
        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={whatsappLink(draft.phone)} target="_blank" rel="noopener noreferrer">
          <Icon name="chat" />
          رد
        </a>
      </div>
    </div>
  )
}

export async function LeadsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'patientData')) return <Denied {...props} title="العملاء" />

  const now = Date.now()
  const today = toCairoDate(new Date())
  const filter = SOURCE_FILTERS.find((item) => item.value === props.searchParams?.source) ?? null

  const [draftResult, loaded, bookingSettings] = await Promise.all([
    req.payload.find({
      collection: 'booking-drafts',
      where: { status: { in: ['open', 'contacted'] } },
      sort: '-createdAt',
      limit: 200,
      depth: 0,
      overrideAccess: false,
      user: req.user,
      req,
    }),
    can(req.user, 'bookings') ? loadMonthBookings(req) : null,
    req.payload.findGlobal({ slug: 'booking-settings', depth: 0, req }),
  ])

  const bookings = (loaded ? dataOf(loaded) : null) ?? []
  const bookingMatches = (booking: Booking) => !filter || filter.sources.includes(booking.source)
  const draftMatches = (draft: BookingDraft) => {
    if (!filter) return true
    if (filter.utm) return filter.utm.test(draft.utm?.source ?? '')
    return filter.value === 'website' && !draft.utm?.source
  }
  const drafts = draftResult.docs.filter(draftMatches)

  const draftLead = (draft: BookingDraft): BoardLead => ({
    key: `draft-${draft.id}`,
    name: draft.patientName || draft.phone,
    phone: draft.phone,
    interest: draft.procedure || (draft.branch ? BRANCH_LABEL[draft.branch] : 'كشف'),
    source: draftSource(draft),
    note: DRAFT_STATUS[draft.status ?? 'open'].label,
    when: ago(draft.createdAt, now),
    profileHref: profileHref(`draft-${draft.id}`, filter),
    draft: { id: draft.id, status: draft.status ?? 'open' },
  })

  const bookingLead = (booking: Booking): BoardLead => ({
    key: booking.notionPageId,
    name: booking.name || 'بدون اسم',
    phone: booking.phone,
    interest: booking.caseType ?? (booking.branch ? BRANCH_LABEL[booking.branch] : 'كشف'),
    source: SOURCE_LABEL[booking.source],
    note: booking.date ? formatDay(booking.date) : STATUS_LABEL[booking.status],
    when: ago(booking.createdAt, now),
    profileHref: profileHref(booking.notionPageId, filter),
    bookingId: booking.notionPageId,
  })

  const staged = bookings.filter(bookingMatches).map((booking) => ({ booking, stage: stageOf(booking, today) }))
  const stages: BoardStage[] = LEAD_STAGES.map((stage) => ({
    id: stage.id,
    label: stage.label,
    leads: stage.id === 'inquiry' ? drafts.map(draftLead) : staged.filter((item) => item.stage === stage.id).map((item) => bookingLead(item.booking)),
  }))

  const selectedKey = typeof props.searchParams?.lead === 'string' ? props.searchParams.lead : null
  const allLeads = stages.flatMap((stage) => stage.leads)
  const selected = allLeads.find((lead) => lead.key === selectedKey) ?? allLeads[0] ?? null
  const selectedBooking = selected?.bookingId ? bookings.find((booking) => booking.notionPageId === selected.bookingId) : undefined
  const selectedDraft = selected?.draft ? draftResult.docs.find((draft) => draft.id === selected.draft?.id) : undefined

  const waiting = draftResult.docs.filter((draft) => draft.status === 'open' && now - Date.parse(draft.createdAt) > WAITING_MINUTES * 60_000)

  return (
    <AdminPage {...props}>
      <Intro
        title="العملاء"
        help="رحلة كل عميل من أول تواصل حتى المتابعة بعد العملية. اسحب البطاقة بين المراحل، أو استخدم الأسهم على الهاتف."
        source={loaded?.state === 'ok' ? 'من الموقع ونوشن' : 'من الموقع بس لحد ما نوشن يتربط'}
      />

      <nav className="gz-chips" aria-label="فلترة بالمصدر">
        <a className="gz-chip" href="?" aria-current={filter === null || undefined}>
          كل المصادر
        </a>
        {SOURCE_FILTERS.map((item) => (
          <a key={item.value} className="gz-chip" href={`?source=${item.value}`} aria-current={filter?.value === item.value || undefined}>
            {item.label}
          </a>
        ))}
      </nav>

      <LeadBoard stages={stages} />

      <EditScope>
        <div className="gz-grid">
          <Card id="profile" title="ملف العميل" meta={selected ? `${selected.name} · ${selected.source}` : 'اختار عميل من اللوحة'} span={7}>
            {selectedBooking ? (
              <BookingProfile booking={selectedBooking} />
            ) : selectedDraft ? (
              <DraftProfile draft={selectedDraft} />
            ) : (
              <Empty title="دوس على اسم أي عميل في اللوحة عشان تشوف رحلته" />
            )}
          </Card>

          <Card title="عملاء مستنيين رد" help="عملاء مرّ على تواصلهم أكثر من ساعة دون رد." span={5}>
            {waiting.length === 0 ? (
              <Empty title="مفيش حد مستني دلوقتي" />
            ) : (
              <div className="gz-list">
                {waiting.slice(0, 6).map((draft) => (
                  <div key={draft.id} className="gz-list-row">
                    <Avatar name={draft.patientName || '؟'} />
                    <span className="gz-grow">
                      <b>
                        <bdi>{draft.patientName || draft.phone}</bdi>
                        {draft.procedure && ` · ${draft.procedure}`}
                      </b>
                      <small>
                        {draftSource(draft)} · {ago(draft.createdAt, now)}
                      </small>
                    </span>
                    <a className="gz-btn gz-btn--ghost gz-btn--sm" href={whatsappLink(draft.phone)} target="_blank" rel="noopener noreferrer">
                      رد
                    </a>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="استرجاع اللي ماكملش" help="ترسل نور رسالة واتساب تلقائية لاستكمال الحجز." span={12}>
            <EditToggle
              slug="booking-settings"
              path="recovery.enabled"
              label="كلّم اللي بدأ الحجز وماكملش"
              help="تُرسل بقالب «حجز غير مكتمل» من صفحة الإشعارات والرسائل."
              checked={bookingSettings.recovery?.enabled}
              disabled={!can(req.user, 'schedule')}
            />
            <div className="gz-fields">
              <EditField
                slug="booking-settings"
                path="recovery.delayMinutes"
                kind="number"
                label="بعد كام دقيقة"
                value={bookingSettings.recovery?.delayMinutes}
                min={15}
                max={1440}
              />
            </div>
          </Card>
        </div>
      </EditScope>
    </AdminPage>
  )
}
