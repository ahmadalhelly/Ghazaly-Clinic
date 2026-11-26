import type { BranchId, BranchSchedule } from '@/domain/branch'

// Used only while Notion cannot be reached (no token yet, or an outage), so the booking card
// never goes blank. Mirrors the Notion tables as of 25 Nov 2026; Notion stays the source of truth.
export const FALLBACK_SCHEDULES: BranchSchedule[] = [
  { notionPageId: '', branch: 'tanta', days: ['sun', 'wed'], hours: 'من 3 مساءً حتى 6 مساءً' },
  { notionPageId: '', branch: 'tagamoa', days: ['tue'], hours: 'من 3 مساءً حتى 5 مساءً' },
  { notionPageId: '', branch: 'online', days: ['sun', 'wed'], hours: 'بعد الساعة 6 مساءً' },
]

export const FALLBACK_FEES: Record<BranchId, number> = { tanta: 450, tagamoa: 600, online: 700 }
