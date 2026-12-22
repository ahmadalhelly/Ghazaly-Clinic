import { setDraftStatus } from '../actions/leads'
import { neighbourStage, type LeadStage, type MoveTarget } from '../data/lead-stages'
import { Tag } from '../ui/Status'

export type BoardLead = {
  key: string
  name: string
  phone?: string
  interest: string
  source: string
  reason?: string
  note: string
  when: string
  profileHref: string
  bookingId?: string
  draft?: { id: number; status: 'open' | 'contacted' | 'booked' | 'dismissed' }
}

type Props = {
  lead: BoardLead
  stage: LeadStage
  pending: boolean
  onDragStart: () => void
  onDragEnd: () => void
  onMove: (to: MoveTarget) => void
}

const DRAFT_ACTIONS = [
  { status: 'contacted', label: 'اتكلمنا' },
  { status: 'dismissed', label: 'مش مهتم' },
] as const

export function LeadCard({ lead, stage, pending, onDragStart, onDragEnd, onMove }: Props) {
  const back = neighbourStage(stage, -1)
  const next = neighbourStage(stage, 1)
  return (
    <article className="gz-lead" draggable={Boolean(lead.bookingId)} onDragStart={onDragStart} onDragEnd={onDragEnd}>
      <a className="gz-lead__name" href={lead.profileHref}>
        <b>
          <bdi>{lead.name}</bdi>
        </b>
      </a>
      {lead.reason && <p className="gz-lead__reason">{lead.reason}</p>}
      <div className="gz-lead__meta">
        <Tag>{lead.interest}</Tag>
        <Tag>{lead.source}</Tag>
      </div>
      <div className="gz-lead__foot">
        <span>{lead.note}</span>
        <span>{lead.when}</span>
      </div>
      {lead.draft && (
        <div className="gz-actions">
          {DRAFT_ACTIONS.filter((action) => action.status !== lead.draft?.status).map((action) => (
            <form key={action.status} action={setDraftStatus}>
              <input type="hidden" name="draftId" value={lead.draft?.id} />
              <input type="hidden" name="status" value={action.status} />
              <button type="submit" className="gz-btn gz-btn--ghost gz-btn--sm">
                {action.label}
              </button>
            </form>
          ))}
        </div>
      )}
      {lead.bookingId && (back || next) && (
        <div className="gz-lead__move">
          <button
            type="button"
            className="gz-btn gz-btn--ghost gz-btn--sm"
            disabled={!back || pending}
            aria-label="المرحلة اللي قبل"
            onClick={() => back && onMove(back)}
          >
            →
          </button>
          <button
            type="button"
            className="gz-btn gz-btn--ghost gz-btn--sm"
            disabled={!next || pending}
            aria-label="المرحلة اللي بعد"
            onClick={() => next && onMove(next)}
          >
            ←
          </button>
        </div>
      )}
    </article>
  )
}
