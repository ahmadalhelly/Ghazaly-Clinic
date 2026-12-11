'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition, type DragEvent } from 'react'

import { moveLead, setDraftStatus } from '../actions/leads'
import type { BookingStage, LeadStage } from '../data/lead-stages'
import { matchesClient } from '../text-search'
import { Pill, Tag } from '../ui/Status'
import { ClientSearch } from './ClientSearch'

export type BoardLead = {
  key: string
  name: string
  phone?: string
  interest: string
  source: string
  note: string
  when: string
  profileHref: string
  bookingId?: string
  draft?: { id: number; status: 'open' | 'contacted' | 'booked' | 'dismissed' }
}

export type BoardStage = { id: LeadStage; label: string; leads: BoardLead[] }

const MOVABLE: BookingStage[] = ['consult', 'decided', 'done', 'followup']

function neighbour(stage: LeadStage, step: -1 | 1): BookingStage | null {
  const index = MOVABLE.indexOf(stage as BookingStage)
  if (index < 0) return null
  return MOVABLE[index + step] ?? null
}

export function LeadBoard({ stages }: { stages: BoardStage[] }) {
  const router = useRouter()
  const [dragged, setDragged] = useState<{ bookingId: string; from: LeadStage } | null>(null)
  const [target, setTarget] = useState<LeadStage | null>(null)
  const [message, setMessage] = useState<{ tone: 'ok' | 'danger'; text: string } | null>(null)
  const [pending, startTransition] = useTransition()
  const [search, setSearch] = useState('')
  const lanes = stages.map((stage) => ({ ...stage, leads: stage.leads.filter((lead) => matchesClient(search, lead.name, lead.phone)) }))

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(null), 2600)
    return () => clearTimeout(timer)
  }, [message])

  const move = (lead: BoardLead, to: BookingStage) =>
    startTransition(async () => {
      if (!lead.bookingId) return
      const result = await moveLead(lead.bookingId, to)
      const label = stages.find((stage) => stage.id === to)?.label ?? ''
      setMessage(result.ok ? { tone: 'ok', text: `${lead.name} اتنقل لـ «${label}»` } : { tone: 'danger', text: result.error })
      if (result.ok) router.refresh()
    })

  const onDrop = (stage: LeadStage) => (event: DragEvent) => {
    event.preventDefault()
    setTarget(null)
    const lead = stages.flatMap((item) => item.leads).find((item) => item.bookingId === dragged?.bookingId)
    if (lead && dragged?.from !== stage && MOVABLE.includes(stage as BookingStage)) move(lead, stage as BookingStage)
    setDragged(null)
  }

  return (
    <>
      <ClientSearch value={search} onChange={setSearch} />
      <div className="gz-board" aria-busy={pending}>
        {lanes.map((stage) => (
          <section
            key={stage.id}
            className="gz-lane gz-glass"
            aria-label={stage.label}
            data-drop-target={target === stage.id || undefined}
            onDragOver={(event) => {
              if (!dragged || !MOVABLE.includes(stage.id as BookingStage)) return
              event.preventDefault()
              setTarget(stage.id)
            }}
            onDragLeave={() => setTarget(null)}
            onDrop={onDrop(stage.id)}
          >
            <div className="gz-lane-head">
              <b>{stage.label}</b>
              <Pill>
                <span className="gz-num">{stage.leads.length}</span>
              </Pill>
            </div>
            {stage.leads.length === 0 ? (
              <p className="gz-empty">{search.trim() ? 'مفيش نتايج' : 'مفيش حد هنا دلوقتي'}</p>
            ) : (
              stage.leads.map((lead) => {
                const back = neighbour(stage.id, -1)
                const next = neighbour(stage.id, 1)
                return (
                  <article
                    key={lead.key}
                    className="gz-lead"
                    draggable={Boolean(lead.bookingId)}
                    onDragStart={() => lead.bookingId && setDragged({ bookingId: lead.bookingId, from: stage.id })}
                    onDragEnd={() => setDragged(null)}
                  >
                    <a className="gz-lead__name" href={lead.profileHref}>
                      <b>
                        <bdi>{lead.name}</bdi>
                      </b>
                    </a>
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
                    )}
                    {lead.bookingId && (back || next) && (
                      <div className="gz-lead__move">
                        <button
                          type="button"
                          className="gz-btn gz-btn--ghost gz-btn--sm"
                          disabled={!back || pending}
                          aria-label="المرحلة اللي قبل"
                          onClick={() => back && move(lead, back)}
                        >
                          →
                        </button>
                        <button
                          type="button"
                          className="gz-btn gz-btn--ghost gz-btn--sm"
                          disabled={!next || pending}
                          aria-label="المرحلة اللي بعد"
                          onClick={() => next && move(lead, next)}
                        >
                          ←
                        </button>
                      </div>
                    )}
                  </article>
                )
              })
            )}
          </section>
        ))}
      </div>
      {message && (
        <div className="gz-toast gz-glass" role="status" data-tone={message.tone}>
          <span>{message.text}</span>
        </div>
      )}
    </>
  )
}
