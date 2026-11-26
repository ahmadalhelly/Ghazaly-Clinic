import type { Payload, PayloadRequest } from 'payload'

import { toCairoDate } from '@/lib/dates'
import { listPageReels, MetaRejectedError, type SocialReel } from '@/lib/social/meta'
import { previewOf } from '@/lib/social/oembed'
import { PLATFORM_NAME, type ReelPlatform } from '@/lib/social/platforms'
import { fetchRemoteFile, IMAGE, VIDEO } from '@/lib/social/remote-file'

const TITLE_LENGTH = 60

export type PageReels = { state: 'ok'; reels: SocialReel[] } | { state: 'missing' | 'rejected' | 'unreachable' }

export type ReelDraft = {
  platform: ReelPlatform
  link: string
  caption: string
  thumbnail: string | null
  videoUrl: string | null
  // The person importing confirms the platform cover and video follow the clinic's imagery rules.
  mediaConfirmed: boolean
}

export async function pageToken(payload: Payload): Promise<string | null> {
  const { metaPageToken } = await payload.findGlobal({ slug: 'integrations', depth: 0, overrideAccess: true, context: { revealSecrets: true } })
  return metaPageToken || null
}

export async function loadPageReels(payload: Payload): Promise<PageReels> {
  const token = await pageToken(payload)
  if (!token) return { state: 'missing' }
  try {
    return { state: 'ok', reels: await listPageReels(token) }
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

type Download = { url: string | null; kind: typeof IMAGE; alt: string; name: string }

async function storeMedia(payload: Payload, user: PayloadRequest['user'], download: Download): Promise<number | null> {
  if (!download.url) return null
  const file = await fetchRemoteFile(download.url, download.kind).catch(() => null)
  if (!file) return null
  const extension = file.mimetype.split('/')[1] ?? 'bin'
  const media = await payload.create({
    collection: 'media',
    data: { alt: download.alt, purpose: 'site', meetsImageryRules: true },
    file: { data: file.data, mimetype: file.mimetype, name: `${download.name}-${Date.now()}.${extension}`, size: file.data.byteLength },
    overrideAccess: false,
    user,
  })
  return media.id
}

async function platformMedia(payload: Payload, user: PayloadRequest['user'], draft: ReelDraft, title: string) {
  if (!draft.mediaConfirmed) return { cover: null, video: null }
  const keep = (what: string) => (error: unknown) => {
    payload.logger.warn({ msg: `reel ${what} import failed`, error: String(error) })
    return null
  }
  const [cover, video] = await Promise.all([
    storeMedia(payload, user, { url: draft.thumbnail, kind: IMAGE, alt: `غلاف ريل: ${title}`, name: 'reel-cover' }).catch(keep('cover')),
    storeMedia(payload, user, { url: draft.videoUrl, kind: VIDEO, alt: `ريل: ${title}`, name: 'reel' }).catch(keep('video')),
  ])
  return { cover, video }
}

// A reel whose video was downloaded plays on the site; the platform link stays for de-duplication.
export async function createReelDraft(payload: Payload, user: PayloadRequest['user'], draft: ReelDraft): Promise<number> {
  const title = titleFromCaption(draft.caption, draft.platform)
  const { cover, video } = await platformMedia(payload, user, draft, title)
  const reel = await payload.create({
    collection: 'reels',
    data: { title, source: video ? 'upload' : draft.platform, video, externalUrl: draft.link, cover, _status: 'draft' },
    draft: true,
    locale: 'ar',
    overrideAccess: false,
    user,
  })
  return reel.id
}

// Fills in the cover and video of reels imported before the site could store them.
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
    const { cover, video } = await platformMedia(
      payload,
      user,
      {
        platform: match.platform,
        link: match.permalink,
        caption: match.caption,
        thumbnail: doc.cover ? null : match.thumbnail,
        videoUrl: doc.video ? null : match.videoUrl,
        mediaConfirmed: true,
      },
      doc.title,
    )
    if (!cover && !video) continue
    await payload.update({
      collection: 'reels',
      id: doc.id,
      data: { ...(cover && { cover }), ...(video && { video, source: 'upload' as const }) },
      draft: doc._status !== 'published',
      locale: 'ar',
      overrideAccess: false,
      user,
    })
    updated += 1
  }
  return updated
}

// Pasted Facebook and Instagram links get their cover from the page's own list; the others from oEmbed.
export async function draftFromLink(payload: Payload, link: string, platform: ReelPlatform, mediaConfirmed: boolean): Promise<ReelDraft> {
  const base: ReelDraft = { platform, link, caption: '', thumbnail: null, videoUrl: null, mediaConfirmed }
  if (platform === 'youtube' || platform === 'tiktok') {
    const preview = await previewOf(link, platform)
    return preview ? { ...base, caption: preview.title, thumbnail: preview.thumbnail } : base
  }
  const page = await loadPageReels(payload)
  const match = page.state === 'ok' ? page.reels.find((reel) => sameLink(reel.permalink, link)) : undefined
  return match ? { ...base, caption: match.caption, thumbnail: match.thumbnail, videoUrl: match.videoUrl } : base
}

function sameLink(a: string, b: string): boolean {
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

export type ReelFilter = { platform?: SocialReel['platform']; from?: string; to?: string; query?: string }

export function filterReels(reels: SocialReel[], filter: ReelFilter): SocialReel[] {
  const query = filter.query?.trim().toLowerCase()
  return reels.filter((reel) => {
    const day = toCairoDate(new Date(reel.publishedAt))
    if (filter.platform && reel.platform !== filter.platform) return false
    if (filter.from && day < filter.from) return false
    if (filter.to && day > filter.to) return false
    return !query || reel.caption.toLowerCase().includes(query)
  })
}
