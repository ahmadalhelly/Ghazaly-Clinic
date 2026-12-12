'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { PULSE_MS } from '@/domain/presence'
import type { TeamMemberNow } from '@/features/staff-presence/presence-service'

import { pulse } from '../actions/presence'
import { FitText } from '../ui/FitText'
import { Avatar } from '../ui/Status'
import { Icon } from './Icon'
import { clockOf, PRESENCE_GROUPS, sinceLabel, whereNow } from './presence-labels'
import { setTeamNow, useTeamNow } from './presence-store'

const ACTIVE_WITHIN_MS = 2 * 60_000
const INTERACTIONS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const

function usePulse(): void {
  const pathname = usePathname()
  const lastInteraction = useRef(Date.now())

  useEffect(() => {
    const touch = () => (lastInteraction.current = Date.now())
    for (const name of INTERACTIONS) window.addEventListener(name, touch, { passive: true })
    return () => {
      for (const name of INTERACTIONS) window.removeEventListener(name, touch)
    }
  }, [])

  useEffect(() => {
    const send = () => {
      if (document.visibilityState !== 'visible') return
      const active = Date.now() - lastInteraction.current < ACTIVE_WITHIN_MS
      pulse({ path: window.location.pathname, active }).then(setTeamNow, () => undefined)
    }
    send()
    const timer = setInterval(send, PULSE_MS)
    document.addEventListener('visibilitychange', send)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', send)
    }
  }, [pathname])
}

function MemberRow({ member, now }: { member: TeamMemberNow; now: Date }) {
  const since = sinceLabel(member)
  return (
    <li className="gz-presence__row" data-state={member.state}>
      <span className="gz-presence__face">
        <Avatar name={member.name} photo={member.photo} />
        <i aria-hidden="true" />
      </span>
      <span className="gz-presence__who">
        <b>
          <FitText text={member.name} firstWordFallback />
        </b>
        <FitText text={member.role ? `${member.role} · ${whereNow(member, now)}` : whereNow(member, now)} />
      </span>
      {since && <small className="gz-presence__since">{since}</small>}
    </li>
  )
}

function PresencePanel({ team }: { team: TeamMemberNow[] }) {
  const now = new Date()
  return (
    <div className="gz-presence__panel" role="dialog" aria-label="الفريق دلوقتي">
      <header>
        <b>الفريق دلوقتي</b>
        <small>{clockOf(now)}</small>
      </header>
      <div className="gz-presence__counts">
        {PRESENCE_GROUPS.map((group) => (
          <span key={group.state} data-state={group.state}>
            <b>{team.filter((member) => member.state === group.state).length}</b>
            {group.title}
          </span>
        ))}
      </div>
      {PRESENCE_GROUPS.map((group) => {
        const members = team.filter((member) => member.state === group.state)
        if (members.length === 0) return null
        return (
          <section key={group.state}>
            <h3>{group.title}</h3>
            <ul>
              {members.map((member) => (
                <MemberRow key={member.id} member={member} now={now} />
              ))}
            </ul>
          </section>
        )
      })}
      <footer>
        <Icon name="lock" />
        بيظهر للمالك واللي معاهم صلاحية «مين أونلاين» بس
      </footer>
    </div>
  )
}

export function Presence() {
  usePulse()
  const team = useTeamNow()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  if (!team) return null
  const online = team.filter((member) => member.state === 'online')
  const label = online.length > 0 ? `${online.length} أونلاين` : 'محدش أونلاين'

  return (
    <div className="gz-presence" ref={box}>
      <button type="button" className="gz-presence__toggle" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`مين أونلاين: ${label}`}>
        {online.length > 0 && (
          <span className="gz-presence__stack" aria-hidden="true">
            {online.slice(0, 3).map((member) => (
              <Avatar key={member.id} name={member.name} photo={member.photo} />
            ))}
          </span>
        )}
        <span className="gz-presence__label">
          <i aria-hidden="true" data-live={online.length > 0 || undefined} />
          {label}
        </span>
      </button>
      {open && <PresencePanel team={team} />}
    </div>
  )
}
