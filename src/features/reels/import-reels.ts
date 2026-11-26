import type { Payload, PayloadRequest } from 'payload'

import { shortReelTitle } from '@/domain/reel'
import { listPageReels, MetaRejectedError, type PageReelsListing, type SocialReel } from '@/lib/social/meta'
import { previewOf } from '@/lib/social/oembed'
import { PLATFORM_NAME, type ReelPlatform } from '@/lib/social/platforms'
import { fetchRemoteFile, IMAGE } from '@/lib/social/remote-file'

const TITLE_LENGTH = 60
const PAGE_REELS_TTL_MS = 3 * 60_000
const PAGE_REELS_KEY = Symbol.for('ghazaly.meta.pageReels')

type PageReelsCache = { at: number; token: string; listing: PageReelsListing }
const scope = globalThis as typeof globalThis & { [PAGE_REELS_KEY]?: PageReelsCache }

export type PageReels = ({ state: 'ok' } & PageReelsListing) | { state: 'missing' | 'rejected' | 'unreachable' }

export type ReelDraft = {
  platform: ReelPlatform
  link: string
  caption: string
  thumbnail: string | null
  platformId: string | null
  // The person importing confirms the platform cover follows the clinic's imagery rules.
  mediaConfirmed: boolean
}

export async function pageToken(payload: Payload): Promise<string | null> {
  const { metaPageToken } = await payload.findGlobal({ slug: 'integrations', depth: 0, overrideAccess: true, context: { revealSecrets: true } })
  return metaPageToken || null
}

export async function loadPageReels(payload: Payload): Promise<PageReels> {
  const token = await pageToken(payload)
  if (!token) return { state: 'missing' }
  const cached = scope[PAGE_REELS_KEY]
  if (cached && cached.token === token && Date.now() - cached.at < PAGE_REELS_TTL_MS) return { state: 'ok', ...cached.listing }
  try {
    const listing = await listPageReels(token)
    scope[PAGE_REELS_KEY] = { at: Date.now(), token, listing }
    return { state: 'ok', ...listing }
  } catch (error) {
    if (error instanceof MetaRejectedError) return { state: 'rejected' }
    payload.logger.warn({ msg: 'page reels fetch failed', error: String(error) })
    return { state: 'unreachable' }
  }
}

export function titleFromCaption(caption: string, platform: ReelPlatform): string {
  const line =
    caption
      .split('\n')
      .map((part) => part.replace(/#[^\s#]+/g, '').trim())
      .find(Boolean) ?? ''
  if (!line) return `ريل من ${PLATFORM_NAME[platform]}`
  return line.length > TITLE_LENGTH ? `${line.slice(0, TITLE_LENGTH - 1).trimEnd()}…` : line
}

async function storeCover(payload: Payload, user: PayloadRequest['user'], url: string | null, title: string): Promise<number | null> {
  if (!url) return null
  const file = await fetchRemoteFile(url, IMAGE).catch(() => null)
  if (!file) return null
  const extension = file.mimetype.split('/')[1] ?? 'jpg'
  const media = await payload.create({
    collection: 'media',
    data: { alt: `غلاف ريل: ${title}`, purpose: 'site', meetsImageryRules: true },
    file: { data: file.data, mimetype: file.mimetype, name: `reel-cover-${Date.now()}.${extension}`, size: file.data.byteLength },
    overrideAccess: false,
    user,
  })
  return media.id
}

function coverOf(payload: Payload, user: PayloadRequest['user'], draft: ReelDraft, title: string): Promise<number | null> {
  if (!draft.mediaConfirmed) return Promise.resolve(null)
  return storeCover(payload, user, draft.thumbnail, title).catch((error: unknown) => {
    payload.logger.warn({ msg: 'reel cover import failed', error: String(error) })
    return null
  })
}

export function platformIdOf(reel: SocialReel): string {
  return reel.key.slice(reel.key.indexOf(':') + 1)
}

// Facebook and Instagram videos are never copied: the site asks Meta for a fresh link each time one plays.
export async function createReelDraft(payload: Payload, user: PayloadRequest['user'], draft: ReelDraft): Promise<number> {
  const title = titleFromCaption(draft.caption, draft.platform)
  const cover = await coverOf(payload, user, draft, title)
  const reel = await payload.create({
    collection: 'reels',
    data: {
      title,
      shortTitle: shortReelTitle(title),
      source: draft.platform,
      platformId: draft.platformId,
      externalUrl: draft.link,
      cover,
      _status: 'draft',
    },
    draft: true,
    locale: 'ar',
    overrideAccess: false,
    user,
  })
  return reel.id
}

// Links older reels to their Meta video so they play on the site, and fills a missing cover.
export async function refreshReelMedia(payload: Payload, user: PayloadRequest['user'], ids: number[]): Promise<number> {
  const page = await loadPageReels(payload)
  if (page.state !== 'ok') return 0
  const { docs } = await payload.find({
    collection: 'reels',
    where: { id: { in: ids } },
    draft: true,
    depth: 0,
    limit: ids.length,
    pagination: false,
    overrideAccess: true,
  })
  let updated = 0
  for (const doc of docs) {
    const match = doc.externalUrl ? page.reels.find((reel) => sameLink(reel.permalink, doc.externalUrl ?? '')) : undefined
    if (!match) continue
    const cover = doc.cover ? null : await coverOf(payload, user, { ...draftOf(match), mediaConfirmed: true }, doc.title)
    await payload.update({
      collection: 'reels',
      id: doc.id,
      data: { source: match.platform, platformId: platformIdOf(match), video: null, ...(cover && { cover }) },
      draft: doc._status !== 'published',
      locale: 'ar',
      overrideAccess: false,
      user,
    })
    updated += 1
  }
  return updated
}

export function draftOf(reel: SocialReel): Omit<ReelDraft, 'mediaConfirmed'> {
  return { platform: reel.platform, link: reel.permalink, caption: reel.caption, thumbnail: reel.thumbnail, platformId: platformIdOf(reel) }
}

// Pasted Facebook and Instagram links get their cover from the page's own list; the others from oEmbed.
export async function draftFromLink(payload: Payload, link: string, platform: ReelPlatform, mediaConfirmed: boolean): Promise<ReelDraft> {
  const base: ReelDraft = { platform, link, caption: '', thumbnail: null, platformId: null, mediaConfirmed }
  if (platform === 'youtube' || platform === 'tiktok') {
    const preview = await previewOf(link, platform)
    return preview ? { ...base, caption: preview.title, thumbnail: preview.thumbnail } : base
  }
  const page = await loadPageReels(payload)
  const match = page.state === 'ok' ? page.reels.find((reel) => sameLink(reel.permalink, link)) : undefined
  return match ? { ...draftOf(match), mediaConfirmed } : base
}

export function sameLink(a: string, b: string): boolean {
  const path = (raw: string) => {
    try {
      return new URL(raw).pathname.replace(/\/+$/, '')
    } catch {
      return raw
    }
  }
  return path(a) === path(b)
}

export async function importedLinks(payload: Payload, links: string[]): Promise<Set<string>> {
  if (links.length === 0) return new Set()
  const { docs } = await payload.find({
    collection: 'reels',
    where: { externalUrl: { in: links } },
    draft: true,
    limit: links.length,
    depth: 0,
    pagination: false,
    select: { externalUrl: true },
    overrideAccess: true,
  })
  return new Set(docs.flatMap((doc) => doc.externalUrl ?? []))
}
