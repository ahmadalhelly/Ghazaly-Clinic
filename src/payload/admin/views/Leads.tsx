import type { AdminViewServerProps } from 'payload'

import type { Booking } from '@/domain/booking'
import { toCairoDate } from '@/lib/dates'
import type { BookingDraft } from '@/payload-types'

import { can } from '../../access/permissions'
import { LeadBoard, type BoardStage } from '../components/LeadBoard'
import type { BoardLead } from '../components/LeadCard'
import { byAppointment, followUpReason, LEAD_STAGES, stageOf, type BookingStage } from '../data/lead-stages'
import { dataOf, loadMonthSheet } from '../data/notion'
import { EditField, EditToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { BRANCH_LABEL, formatDay, formatMonth, SOURCE_LABEL } from '../labels'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Avatar, Empty } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'
import { BookingProfile, DRAFT_STATUS, DraftProfile, WAITING_MINUTES, ago, draftSource, profileHref, whatsappLink } from './leads/Profiles'
import { SOURCE_FILTERS } from './leads/filters'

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
    can(req.user, 'bookings') ? loadMonthSheet(req) : null,
    req.payload.findGlobal({ slug: 'booking-settings', depth: 0, req }),
  ])

  const sheet = loaded ? dataOf(loaded) : null
  const bookings = sheet?.bookings ?? []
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
    when: `بدأ ${ago(draft.createdAt, now)}`,
    profileHref: profileHref(`draft-${draft.id}`, filter),
    draft: { id: draft.id, status: draft.status ?? 'open' },
  })

  const bookingLead = (booking: Booking, stage: BookingStage): BoardLead => ({
    key: booking.notionPageId,
    name: booking.name || 'بدون اسم',
    phone: booking.phone,
    interest: booking.caseType ?? (booking.branch ? BRANCH_LABEL[booking.branch] : 'كشف'),
    source: SOURCE_LABEL[booking.source],
    reason: stage === 'followup' ? followUpReason(booking) : undefined,
    note: booking.date ? `الكشف ${formatDay(booking.date)}` : 'لسه من غير ميعاد',
    when: `اتسجل ${ago(booking.createdAt, now)}`,
    profileHref: profileHref(booking.notionPageId, filter),
    bookingId: booking.notionPageId,
  })

  const matching = bookings.filter(bookingMatches)
  const bookingLeads = (stage: BookingStage) =>
    matching
      .filter((booking) => stageOf(booking, today) === stage)
      .sort(byAppointment(stage))
      .map((booking) => bookingLead(booking, stage))
  const stages: BoardStage[] = LEAD_STAGES.map((stage) => ({
    ...stage,
    leads: stage.id === 'inquiry' ? drafts.map(draftLead) : bookingLeads(stage.id),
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
        lead={
          sheet
            ? `كل اللي حجزوا كشف في شيت ${formatMonth(sheet.month.key)} على نوشن، ومعاهم اللي بدأوا حجز على الموقع وماكملوش. كل عمود بيقول العميل واقف فين.`
            : 'اللي بدأوا حجز على الموقع وماكملوش. كل عمود بيقول العميل واقف فين.'
        }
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
                min={1}
                max={1440}
                hint="من دقيقة إلى 1440 دقيقة (يوم). المدة الأقل من 15 قد تصل إلى زائر ما زال يكتب بياناته."
              />
            </div>
          </Card>
        </div>
      </EditScope>
    </AdminPage>
  )
}
