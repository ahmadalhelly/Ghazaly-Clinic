import type { PresenceState } from '@/domain/presence'
import { sameCairoDay } from '@/domain/presence'
import type { TeamMemberNow } from '@/features/staff-presence/presence-service'

const clock = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' })
const day = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' })

export const PRESENCE_GROUPS: { state: PresenceState; title: string }[] = [
  { state: 'online', title: 'أونلاين' },
  { state: 'idle', title: 'مش نشط' },
  { state: 'away', title: 'مش فاتح' },
]

export const clockOf = (at: string | Date): string => clock.format(new Date(at))

function lastSeen(at: string | null, now: Date): string {
  if (!at) return 'لسه ما فتحش اللوحة'
  if (sameCairoDay(at, now)) return `آخر ظهور النهارده ${clockOf(at)}`
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  return sameCairoDay(at, yesterday) ? `آخر ظهور امبارح ${clockOf(at)}` : `آخر ظهور ${day.format(new Date(at))}`
}

function quietFor(since: number, now: Date): string {
  const minutes = Math.max(1, Math.round((now.getTime() - since) / 60_000))
  return minutes < 60 ? `${minutes} د` : `${Math.round(minutes / 60)} س`
}

export function whereNow(member: TeamMemberNow, now: Date): string {
  if (member.state === 'away') return lastSeen(member.seenAt, now)
  if (member.state === 'idle') return member.activeAt ? `من غير حركة من ${quietFor(Date.parse(member.activeAt), now)}` : 'من غير حركة'
  return member.page ? `في ${member.page}` : 'في اللوحة'
}

export const sinceLabel = (member: TeamMemberNow): string | null =>
  member.state !== 'away' && member.firstSeenAt ? `فاتح من ${clockOf(member.firstSeenAt)}` : null
