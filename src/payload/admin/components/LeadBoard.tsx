'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition, type DragEvent } from 'react'

import { moveLead } from '../actions/leads'
import { isMoveTarget, type LeadStage, type MoveTarget } from '../data/lead-stages'
import { matchesClient } from '../text-search'
import { Pill } from '../ui/Status'
import { ClientSearch } from './ClientSearch'
import { LeadCard, type BoardLead } from './LeadCard'

export type BoardStage = { id: LeadStage; label: string; about: string; leads: BoardLead[] }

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

  const move = (lead: BoardLead, to: MoveTarget) =>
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
    if (lead && dragged?.from !== stage && isMoveTarget(stage)) move(lead, stage)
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
              if (!dragged || !isMoveTarget(stage.id)) return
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
              <small>{stage.about}</small>
            </div>
            {stage.leads.length === 0 ? (
              <p className="gz-empty">{search.trim() ? 'مفيش نتايج' : 'مفيش حد هنا دلوقتي'}</p>
            ) : (
              <div className="gz-lane-list" tabIndex={0} role="group" aria-label={`عملاء ${stage.label}`}>
                {stage.leads.map((lead) => (
                  <LeadCard
                    key={lead.key}
                    lead={lead}
                    stage={stage.id}
                    pending={pending}
                    onDragStart={() => lead.bookingId && setDragged({ bookingId: lead.bookingId, from: stage.id })}
                    onDragEnd={() => setDragged(null)}
                    onMove={(to) => move(lead, to)}
                  />
                ))}
              </div>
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
