import config from '@payload-config'
import { getPayload, type Payload } from 'payload'

import { MetaRejectedError, videoSourceOf } from '@/lib/social/meta'
import { isAllowedMediaUrl } from '@/lib/social/remote-file'
import type { Reel as ReelDoc } from '@/payload-types'

import { loadPageReels, pageToken, platformIdOf, sameLink } from './import-reels'

const SOURCES_KEY = Symbol.for('ghazaly.reels.videoSources')
const IDS_KEY = Symbol.for('ghazaly.reels.platformIds')
// Meta's signed links last hours; refreshing well before that keeps playback from failing mid-day.
const TTL_MS = 20 * 60_000

type Cached = { url: string; at: number }
type Scope = typeof globalThis & { [SOURCES_KEY]?: Map<number, Cached>; [IDS_KEY]?: Map<number, string> }

const scope = globalThis as Scope

function cache(): Map<number, Cached> {
  scope[SOURCES_KEY] ??= new Map()
  return scope[SOURCES_KEY]
}

function knownIds(): Map<number, string> {
  scope[IDS_KEY] ??= new Map()
  return scope[IDS_KEY]
}

// Reels imported before their Meta id was stored are matched to the page by their link once, then remembered.
export async function platformIdFor(payload: Payload, reel: Pick<ReelDoc, 'id' | 'platformId' | 'externalUrl'>): Promise<string | null> {
  if (reel.platformId) return reel.platformId
  const known = knownIds().get(reel.id)
  if (known) return known
  if (!reel.externalUrl) return null
  const page = await loadPageReels(payload)
  const match = page.state === 'ok' ? page.reels.find((item) => sameLink(item.permalink, reel.externalUrl ?? '')) : undefined
  if (!match) return null
  const id = platformIdOf(match)
  knownIds().set(reel.id, id)
  return id
}

// Only published Facebook or Instagram reels resolve, and only to Meta's own video CDN.
export async function reelVideoUrl(id: number): Promise<string | null> {
  const known = cache().get(id)
  if (known && Date.now() - known.at < TTL_MS) return known.url

  const payload = await getPayload({ config })
  const reel = await payload.findByID({ collection: 'reels', id, depth: 0, overrideAccess: false, disableErrors: true })
  if (!reel || (reel.source !== 'facebook' && reel.source !== 'instagram')) return null
  const token = await pageToken(payload)
  if (!token) return null

  try {
    const platformId = await platformIdFor(payload, reel)
    if (!platformId) return null
    const url = await videoSourceOf(token, reel.source, platformId)
    if (!url || !isAllowedMediaUrl(url)) return null
    cache().set(id, { url, at: Date.now() })
    return url
  } catch (error) {
    payload.logger.warn({ msg: 'reel video lookup failed', reel: id, rejected: error instanceof MetaRejectedError })
    return null
  }
}
