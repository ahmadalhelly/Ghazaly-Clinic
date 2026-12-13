import type { Payload } from 'payload'

import { toCairoDate } from '@/lib/dates'

import { lookAlikePairs, nameKey, type LookAlike } from '../admin/data/cases'
import { dataOf, loadMonthsBookings } from '../admin/data/notion'
import { shiftMonth } from '../admin/data/report-range'
import { notifyTeam } from './notify-team'

const CHECK_EVERY_MS = 30 * 60_000

const REASON: Record<LookAlike, string> = { samePhone: 'نفس التليفون باسم مختلف', sameName: 'نفس الاسم بتليفون مختلف' }

const state = globalThis as typeof globalThis & { caseReviewCheckedAt?: number }

// Rows that share only a phone or only a name may or may not be one patient, so the team decides, once per pair.
export async function flagLookAlikeCases(payload: Payload): Promise<void> {
  if (Date.now() - (state.caseReviewCheckedAt ?? 0) < CHECK_EVERY_MS) return
  state.caseReviewCheckedAt = Date.now()
  const current = toCairoDate(new Date()).slice(0, 7)
  const sheets = dataOf(await loadMonthsBookings({ payload }, [shiftMonth(current, -1), current]))
  for (const sheet of sheets ?? []) {
    for (const { first, second, match } of lookAlikePairs(sheet.bookings)) {
      const link = `/admin/bookings?month=${sheet.month}&show=all&booking=${second.notionPageId}`
      const { totalDocs } = await payload.count({
        collection: 'alerts',
        where: { event: { equals: 'caseReview' }, link: { equals: link } },
        overrideAccess: true,
      })
      if (totalDocs > 0) continue
      await notifyTeam(payload, 'caseReview', { title: `راجع «${nameKey(first.name)}» و«${nameKey(second.name)}»: ${REASON[match]}`, link })
    }
  }
}
