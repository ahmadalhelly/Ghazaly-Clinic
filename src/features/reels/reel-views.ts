import type { Payload } from 'payload'

import { logger } from '@/lib/logger'
import { MetaRejectedError, reelViews } from '@/lib/social/meta'

import { pageToken } from './import-reels'
import { platformIdFor } from './reel-video'

const VIEWS_KEY = Symbol.for('ghazaly.reels.views')
const TTL_MS = 10 * 60_000
const PARALLEL = 6

type Cached = { views: number | null; at: number }
type Scope = typeof globalThis & { [VIEWS_KEY]?: Map<number, Cached> }

const scope = globalThis as Scope

function cache(): Map<number, Cached> {
  scope[VIEWS_KEY] ??= new Map()
  return scope[VIEWS_KEY]
}

export type ReelViewCounts = { views: Record<number, number>; problem: string | null }

export async function viewsOfReels(payload: Payload, ids: number[]): Promise<ReelViewCounts> {
  const now = Date.now()
  const views: Record<number, number> = {}
  const stale = ids.filter((id) => {
    const known = cache().get(id)
    if (!known || now - known.at > TTL_MS) return true
    if (known.views !== null) views[id] = known.views
    return false
  })
  if (stale.length === 0) return { views, problem: null }

  const token = await pageToken(payload)
  if (!token) return { views, problem: 'اربط توكن صفحة فيسبوك في التكاملات عشان تظهر المشاهدات.' }
  const { docs } = await payload.find({
    collection: 'reels',
    where: { id: { in: stale }, source: { in: ['facebook', 'instagram'] } },
    limit: stale.length,
    depth: 0,
    draft: true,
    overrideAccess: true,
    select: { source: true, platformId: true, externalUrl: true },
  })

  let problem: string | null = null
  let next = 0
  const worker = async () => {
    while (next < docs.length) {
      const reel = docs[next++]
      if (!reel || problem || (reel.source !== 'facebook' && reel.source !== 'instagram')) continue
      try {
        const platformId = await platformIdFor(payload, reel)
        const count = platformId ? await reelViews(token, reel.source, platformId) : null
        cache().set(reel.id, { views: count, at: Date.now() })
        if (count !== null) views[reel.id] = count
      } catch (error) {
        if (!(error instanceof MetaRejectedError)) {
          logger.warn('reel views unavailable', { reel: reel.id, error: String(error) })
          continue
        }
        problem = error.missingPermission
          ? 'توكن الصفحة ناقصه صلاحية read_insights أو instagram_manage_insights.'
          : `فيسبوك ما رجّعش المشاهدات${error.reason ? `: ${error.reason}` : ''}`
      }
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, worker))
  return { views, problem }
}
