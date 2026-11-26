import config from '@payload-config'
import { getPayload } from 'payload'

import { MetaRejectedError, videoSourceOf } from '@/lib/social/meta'
import { isAllowedMediaUrl } from '@/lib/social/remote-file'

import { pageToken } from './import-reels'

const SOURCES_KEY = Symbol.for('ghazaly.reels.videoSources')
// Meta's signed links last hours; refreshing well before that keeps playback from failing mid-day.
const TTL_MS = 20 * 60_000

type Cached = { url: string; at: number }
type Scope = typeof globalThis & { [SOURCES_KEY]?: Map<number, Cached> }

function cache(): Map<number, Cached> {
  const scope = globalThis as Scope
  scope[SOURCES_KEY] ??= new Map()
  return scope[SOURCES_KEY]
}

// Only published Facebook or Instagram reels resolve, and only to Meta's own video CDN.
export async function reelVideoUrl(id: number): Promise<string | null> {
  const known = cache().get(id)
  if (known && Date.now() - known.at < TTL_MS) return known.url

  const payload = await getPayload({ config })
  const reel = await payload.findByID({ collection: 'reels', id, depth: 0, overrideAccess: false, disableErrors: true })
  if (!reel || (reel.source !== 'facebook' && reel.source !== 'instagram') || !reel.platformId) return null
  const token = await pageToken(payload)
  if (!token) return null

  try {
    const url = await videoSourceOf(token, reel.source, reel.platformId)
    if (!url || !isAllowedMediaUrl(url)) return null
    cache().set(id, { url, at: Date.now() })
    return url
  } catch (error) {
    payload.logger.warn({ msg: 'reel video lookup failed', reel: id, rejected: error instanceof MetaRejectedError })
    return null
  }
}
