import type { Payload, PayloadRequest } from 'payload'

import { listPageReels, MetaRejectedError, type SocialReel } from '@/lib/social/meta'
import { previewOf } from '@/lib/social/oembed'
import { PLATFORM_NAME, type ReelPlatform } from '@/lib/social/platforms'
import { fetchRemoteImage } from '@/lib/social/remote-image'

const TITLE_LENGTH = 60

export type PageReels = { state: 'ok'; reels: SocialReel[] } | { state: 'missing' | 'rejected' | 'unreachable' }

export type ReelDraft = {
  platform: ReelPlatform
  link: string
  caption: string
  thumbnail: string | null
  // The person importing confirms the platform cover follows the clinic's imagery rules.
  coverConfirmed: boolean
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

async function coverFor(payload: Payload, user: PayloadRequest['user'], draft: ReelDraft, title: string): Promise<number | null> {
  if (!draft.coverConfirmed || !draft.thumbnail) return null
  const image = await fetchRemoteImage(draft.thumbnail)
  if (!image) return null
  const extension = image.mimetype.split('/')[1] ?? 'jpg'
  const media = await payload.create({
    collection: 'media',
    data: { alt: `غلاف ريل: ${title}`, purpose: 'site', meetsImageryRules: true },
    file: { data: image.data, mimetype: image.mimetype, name: `reel-cover-${Date.now()}.${extension}`, size: image.data.byteLength },
    overrideAccess: false,
    user,
  })
  return media.id
}

export async function createReelDraft(payload: Payload, user: PayloadRequest['user'], draft: ReelDraft): Promise<number> {
  const title = titleFromCaption(draft.caption, draft.platform)
  const cover = await coverFor(payload, user, draft, title).catch((error: unknown) => {
    payload.logger.warn({ msg: 'reel cover import failed', error: String(error) })
    return null
  })
  const reel = await payload.create({
    collection: 'reels',
    data: { title, source: draft.platform, externalUrl: draft.link, cover, _status: 'draft' },
    draft: true,
    locale: 'ar',
    overrideAccess: false,
    user,
  })
  return reel.id
}

// Pasted Facebook and Instagram links get their cover from the page's own list; the others from oEmbed.
export async function draftFromLink(payload: Payload, link: string, platform: ReelPlatform, coverConfirmed: boolean): Promise<ReelDraft> {
  const base: ReelDraft = { platform, link, caption: '', thumbnail: null, coverConfirmed }
  if (platform === 'youtube' || platform === 'tiktok') {
    const preview = await previewOf(link, platform)
    return preview ? { ...base, caption: preview.title, thumbnail: preview.thumbnail } : base
  }
  const page = await loadPageReels(payload)
  const match = page.state === 'ok' ? page.reels.find((reel) => sameLink(reel.permalink, link)) : undefined
  return match ? { ...base, caption: match.caption, thumbnail: match.thumbnail } : base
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
