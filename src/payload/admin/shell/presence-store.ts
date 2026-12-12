import { useSyncExternalStore } from 'react'

import type { TeamMemberNow } from '@/features/staff-presence/presence-service'

// Filled by the pulse in the header, read by the header button and the home card, so one request feeds both.
let team: TeamMemberNow[] | null = null
const listeners = new Set<() => void>()

export function setTeamNow(next: TeamMemberNow[] | null): void {
  team = next
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useTeamNow = (): TeamMemberNow[] | null =>
  useSyncExternalStore(
    subscribe,
    () => team,
    () => null,
  )
