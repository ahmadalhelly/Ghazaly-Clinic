type Timed = { accessUntil?: string | null; isOwner?: boolean | null }

// An owner's account never runs out, so a date left on it can't lock the clinic out of its own dashboard.
export function accessEnded(member: Timed, now = Date.now()): boolean {
  return !member.isOwner && Boolean(member.accessUntil) && Date.parse(member.accessUntil ?? '') <= now
}

const instant = (date: string | null | undefined) => (date ? Date.parse(date) : 0)

// A temporary member can't hand out access that outlives their own. `null` means permanent.
export function cappedAccess(wanted: string | null | undefined, giver: Timed | null): string | null {
  const own = giver && !giver.isOwner ? (giver.accessUntil ?? null) : null
  if (!own) return wanted ?? null
  return wanted && Date.parse(wanted) <= Date.parse(own) ? wanted : own
}

export function outlives(member: Timed, giver: Timed | null): boolean {
  return instant(cappedAccess(member.accessUntil, giver)) !== instant(member.accessUntil)
}
