'use client'

import { sinceLabel, whereNow } from '../shell/presence-labels'
import { useTeamNow } from '../shell/presence-store'
import { Avatar } from '../ui/Status'

// Phones get the team on the home page instead of a header button; the header pulse keeps it current.
export function TeamNowCard() {
  const team = useTeamNow()
  if (!team || team.length === 0) return null
  const now = new Date()
  const online = team.filter((member) => member.state === 'online').length

  return (
    <section className="gz-card gz-team-now" aria-label="الفريق دلوقتي">
      <header className="gz-card-head">
        <div>
          <h2>الفريق دلوقتي</h2>
          <p>
            {online} من {team.length} أونلاين
          </p>
        </div>
      </header>
      <ul className="gz-team-now__rail">
        {team.map((member) => {
          const since = sinceLabel(member)
          return (
            <li key={member.id} data-state={member.state}>
              <span className="gz-presence__face">
                <Avatar name={member.name} photo={member.photo} />
                <i aria-hidden="true" />
              </span>
              <b>{member.name}</b>
              <small>{whereNow(member, now)}</small>
              {since && <small>{since}</small>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
