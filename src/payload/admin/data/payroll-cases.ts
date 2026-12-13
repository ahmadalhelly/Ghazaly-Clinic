import type { Payload } from 'payload'

import { caseOwner, type Booking, type BookingSource } from '@/domain/booking'
import type { Member } from '@/features/payroll/commission'

import { caseGroups } from './cases'

export const CASE_CHOICES = ['share', 'member', 'exclude'] as const

export type CaseChoice = (typeof CASE_CHOICES)[number]

export type CaseDecision = { choice: CaseChoice; member: number | null }

export type DuplicateCopy = { id: string; owner: string; source: BookingSource; done: boolean }

export type Duplicate = { key: string; patient: string; copies: DuplicateCopy[]; decision: CaseDecision }

const SHARE: CaseDecision = { choice: 'share', member: null }

const ownerKey = (booking: Booking) => (caseOwner(booking) ?? '').trim().toLocaleLowerCase('ar')

export const duplicateKey = (copies: Pick<Booking, 'notionPageId'>[]) =>
  copies
    .map((copy) => copy.notionPageId)
    .sort()
    .join('+')

// A patient entered twice is paid once. When two people followed the copies up, the case goes to the shared pool
// unless the owner decided otherwise for that patient.
export function resolveDuplicates(
  bookings: Booking[],
  members: Member[],
  decisions: Map<string, CaseDecision>,
): { bookings: Booking[]; duplicates: Duplicate[] } {
  const counted: Booking[] = []
  const duplicates: Duplicate[] = []
  for (const group of caseGroups(bookings)) {
    const kept = group.find((booking) => booking.outcome === 'done') ?? group[group.length - 1]
    if (!kept) continue
    if (group.length === 1) {
      counted.push(kept)
      continue
    }
    const key = duplicateKey(group)
    const shared = new Set(group.map(ownerKey)).size > 1
    const decision = (shared && decisions.get(key)) || SHARE
    if (kept.outcome === 'done') {
      duplicates.push({
        key,
        patient: kept.name,
        copies: group.map((booking) => ({
          id: booking.notionPageId,
          owner: caseOwner(booking) ?? '',
          source: booking.source,
          done: booking.outcome === 'done',
        })),
        decision: shared ? decision : { choice: 'member', member: null },
      })
    }
    if (!shared) counted.push(kept)
    else if (decision.choice === 'share') counted.push({ ...kept, source: 'callCenter' })
    else if (decision.choice === 'member') {
      const member = members.find((row) => row.id === decision.member)
      counted.push(member ? { ...kept, followedUpBy: member.notionName || member.name } : { ...kept, source: 'callCenter' })
    }
  }
  return { bookings: counted, duplicates }
}

export async function loadCaseDecisions(payload: Payload, months: string[]): Promise<Map<string, CaseDecision>> {
  const { docs } = await payload.find({ collection: 'case-decisions', where: { month: { in: months } }, limit: 1000, depth: 0, overrideAccess: true })
  return new Map(
    docs.map((doc) => [
      doc.key,
      { choice: CASE_CHOICES.find((choice) => choice === doc.choice) ?? 'share', member: typeof doc.member === 'number' ? doc.member : null },
    ]),
  )
}

export type DuplicateSummary = { key: string; month: string; patient: string; copies: Omit<DuplicateCopy, 'id'>[]; counting: string }

// What the commission page decided for each duplicate, in words, so the moderators can read it without the controls.
export function summarizeDuplicates(month: string, duplicates: Duplicate[], members: Pick<Member, 'id' | 'name'>[]): DuplicateSummary[] {
  return duplicates.map((duplicate) => {
    const shared = new Set(duplicate.copies.map((copy) => copy.owner)).size > 1
    const member = members.find((row) => row.id === duplicate.decision.member)
    const counting = !shared
      ? 'نفس المودريتور، اتحسبت مرة'
      : duplicate.decision.choice === 'exclude'
        ? 'متتحسبش في الكوميشن'
        : duplicate.decision.choice === 'member' && member
          ? `اتحسبت لـ ${member.name}`
          : 'شير بين الفريق'
    return {
      key: duplicate.key,
      month,
      patient: duplicate.patient,
      copies: duplicate.copies.map(({ owner, source, done }) => ({ owner, source, done })),
      counting,
    }
  })
}
