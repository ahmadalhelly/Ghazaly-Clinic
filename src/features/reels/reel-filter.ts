import type { ReelPlatform } from '@/lib/social/platforms'

export type ReelFilter = { platform?: ReelPlatform; from?: string; to?: string; query?: string }

export type FilterableReel = { platform: ReelPlatform; day: string; text: string }

export function matchesReelFilter(reel: FilterableReel, filter: ReelFilter): boolean {
  const query = filter.query?.trim().toLowerCase()
  if (filter.platform && reel.platform !== filter.platform) return false
  if (filter.from && reel.day < filter.from) return false
  if (filter.to && reel.day > filter.to) return false
  return !query || reel.text.toLowerCase().includes(query)
}
