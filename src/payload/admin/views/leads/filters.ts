import type { BookingSource } from '@/domain/booking'

export type SourceFilter = { value: string; label: string; sources: BookingSource[]; utm: RegExp | null }

export const SOURCE_FILTERS: SourceFilter[] = [
  { value: 'meta', label: 'Meta Ads', sources: ['facebook', 'instagram', 'messenger'], utm: /facebook|instagram|meta|fb|ig/i },
  { value: 'noor', label: 'نور', sources: ['whatsapp'], utm: /noor|whatsapp/i },
  { value: 'google', label: 'بحث جوجل', sources: [], utm: /google/i },
  { value: 'tiktok', label: 'TikTok', sources: ['tiktok'], utm: /tiktok/i },
  { value: 'referral', label: 'إحالة', sources: [], utm: /referral|refer/i },
  { value: 'website', label: 'الموقع', sources: ['website'], utm: null },
  { value: 'calls', label: 'التليفون', sources: ['callCenter'], utm: null },
]
