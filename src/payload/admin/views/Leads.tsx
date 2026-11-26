import type { AdminViewServerProps } from 'payload'

import type { Booking, BookingSource } from '@/domain/booking'
import { toCairoDate } from '@/lib/dates'
import type { BookingDraft } from '@/payload-types'

import { can } from '../../access/permissions'
import { setDraftStatus } from '../actions/leads'
import { dataOf, loadMonthBookings } from '../data/notion'
import { EditField, EditToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { BRANCH_LABEL, formatDateTime, SOURCE_LABEL } from '../labels'
import { Icon } from '../shell/Icon'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Avatar, Empty, Pill, Tag } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

type Lead = { key: string; name: string; interest: string; source: string; when: string; draft?: BookingDraft; href?: string }

type Stage = { id: string; label: string; leads: Lead[] }

const SOURCE_FILTERS: { value: string; label: string; sources: BookingSource[] }[] = [
  { value: 'meta', label: 'Meta', sources: ['facebook', 'instagram', 'messenger'] },
  { value: 'tiktok', label: 'TikTok', sources: ['tiktok'] },
  { value: 'whatsapp', label: 'واتساب ونور', sources: ['whatsapp'] },
  { value: 'website', label: 'الموقع', sources: ['website'] },
  { value: 'calls', label: 'التليفون', sources: ['callCenter'] },
]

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

function fromBooking(booking: Booking, now: number, href: string): Lead {
  return {
    key: booking.notionPageId,
    name: booking.name || 'بدون اسم',
    interest: booking.caseType ?? (booking.branch ? BRANCH_LABEL[booking.branch] : 'كشف'),
    source: SOURCE_LABEL[booking.source],
    when: ago(booking.createdAt, now),
    href,
  }
}

function whatsappLink(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  return `https://wa.me/${digits.startsWith('0') ? `2${digits}` : digits}`
}

function LeadCard({ lead }: { lead: Lead }) {
  return (
    <div className="gz-lead">
      <b>
        <bdi>{lead.name}</bdi>
      </b>
      <div className="gz-lead__meta">
        <Tag>{lead.interest}</Tag>
        <Tag>{lead.source}</Tag>
      </div>
      <div className="gz-lead__foot">
        <span>{lead.draft ? (lead.draft.status === 'contacted' ? 'نور كلمته' : 'مستني') : 'في شيت الشهر'}</span>
        <span>{lead.when}</span>
      </div>
      {lead.draft ? (
        <div className="gz-actions">
          {(['contacted', 'dismissed'] as const)
            .filter((status) => status !== lead.draft?.status)
            .map((status) => (
              <form key={status} action={setDraftStatus}>
                <input type="hidden" name="draftId" value={lead.draft?.id} />
                <input type="hidden" name="status" value={status} />
                <button type="submit" className="gz-btn gz-btn--ghost gz-btn--sm">
                  {status === 'contacted' ? 'اتكلمنا' : 'مش مهتم'}
                </button>
              </form>
            ))}
        </div>
      ) : (
        lead.href && (
          <a className="gz-btn gz-btn--ghost gz-btn--sm" href={lead.href}>
            افتح الحجز
          </a>
        )
      )}
    </div>
  )
}

export async function LeadsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'patientData')) return <Denied {...props} title="العملاء" />

  const admin = req.payload.config.routes.admin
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
  const matches = (booking: Booking) => !filter || filter.sources.includes(booking.source)
  const drafts = filter && filter.value !== 'website' ? [] : draftResult.docs
  const bookingsHref = `${admin}/bookings`
  const live = bookings.filter((booking) => booking.status !== 'cancelled' && matches(booking))

  const stages: Stage[] = [
    {
      id: 'inquiry',
      label: 'بدأوا الحجز',
      leads: drafts.map((draft) => ({
        key: `draft-${draft.id}`,
        name: draft.patientName || draft.phone,
        interest: draft.procedure || (draft.branch ? BRANCH_LABEL[draft.branch] : 'كشف'),
        source: draftSource(draft),
        when: ago(draft.createdAt, now),
        draft,
      })),
    },
    {
      id: 'consult',
      label: 'كشف محجوز',
      leads: live.filter((b) => b.date && b.date >= today && b.status !== 'followUp').map((b) => fromBooking(b, now, bookingsHref)),
    },
    { id: 'decided', label: 'عملية متحددة', leads: live.filter((b) => b.outcome === 'preparing').map((b) => fromBooking(b, now, bookingsHref)) },
    { id: 'done', label: 'اتعملت', leads: live.filter((b) => b.outcome === 'done').map((b) => fromBooking(b, now, bookingsHref)) },
    {
      id: 'followup',
      label: 'متابعة',
      leads: live.filter((b) => b.status === 'followUp' || b.outcome === 'hesitant').map((b) => fromBooking(b, now, bookingsHref)),
    },
  ]

  const waiting = draftResult.docs.filter((draft) => draft.status === 'open' && now - Date.parse(draft.createdAt) > WAITING_MINUTES * 60_000)

  return (
    <AdminPage {...props}>
      <Intro
        title="العملاء"
        lead="كل عميل من أول ما يبدأ الحجز لحد المتابعة بعد العملية. اللي بدأوا وماكملوش من الموقع، والباقي من شيت الشهر في نوشن."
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

      <div className="gz-board">
        {stages.map((stage) => (
          <section key={stage.id} className="gz-lane gz-glass" aria-label={stage.label}>
            <div className="gz-lane-head">
              <b>{stage.label}</b>
              <Pill>
                <span className="gz-num">{stage.leads.length}</span>
              </Pill>
            </div>
            {stage.leads.length === 0 ? (
              <p className="gz-empty">مفيش حد هنا دلوقتي</p>
            ) : (
              stage.leads.map((lead) => <LeadCard key={lead.key} lead={lead} />)
            )}
          </section>
        ))}
      </div>

      <EditScope>
        <div className="gz-grid">
          <Card title="استرجاع اللي ماكملش" sub="نور بتبعتله رسالة واتساب لوحدها" span={7}>
            <EditToggle
              slug="booking-settings"
              path="recovery.enabled"
              label="كلّم اللي بدأ الحجز وماكملش"
              sub="بقالب «حجز ماكملش» من الإشعارات والرسائل"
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

          <Card title="عملاء مستنيين رد" sub="بدأوا من أكتر من ساعة ومحدش كلمهم" span={5}>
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
                        {draftSource(draft)} · {formatDateTime(draft.createdAt)}
                      </small>
                    </span>
                    <a className="gz-btn gz-btn--ghost gz-btn--sm" href={whatsappLink(draft.phone)} target="_blank" rel="noopener noreferrer">
                      <Icon name="chat" />
                      رد
                    </a>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </EditScope>
    </AdminPage>
  )
}
