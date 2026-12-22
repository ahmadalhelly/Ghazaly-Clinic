import type { Branch, BranchId } from '@/domain/branch'

const WINDOW_MS = 24 * 60 * 60_000

// Drafts older than a day past the delay are left alone, so turning the messages on never writes to old visitors.
export function recoveryWindow(now: number, delayMinutes: number): { from: string; to: string } {
  const to = now - delayMinutes * 60_000
  return { from: new Date(to - WINDOW_MS).toISOString(), to: new Date(to).toISOString() }
}

export function nearestOpenDay(branches: Pick<Branch, 'id' | 'openDates'>[], branch: BranchId | null): string | null {
  const dates = branches.filter((entry) => !branch || entry.id === branch).flatMap((entry) => entry.openDates.slice(0, 1))
  return dates.sort((a, b) => a.iso.localeCompare(b.iso))[0]?.label ?? null
}
