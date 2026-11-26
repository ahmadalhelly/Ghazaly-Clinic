import type { ReelPlatform } from './platforms'

const ENDPOINT: Partial<Record<ReelPlatform, string>> = {
  youtube: 'https://www.youtube.com/oembed',
  tiktok: 'https://www.tiktok.com/oembed',
}
const TIMEOUT_MS = 8_000

export type LinkPreview = { title: string; thumbnail: string | null }

// YouTube and TikTok publish their covers through public oEmbed; Facebook and Instagram need the page token.
export async function previewOf(link: string, platform: ReelPlatform): Promise<LinkPreview | null> {
  const endpoint = ENDPOINT[platform]
  if (!endpoint) return null
  const url = new URL(endpoint)
  url.searchParams.set('url', link)
  url.searchParams.set('format', 'json')
  const response = await fetch(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null)
  if (!response?.ok) return null
  const body = (await response.json().catch(() => null)) as { title?: unknown; thumbnail_url?: unknown } | null
  return {
    title: typeof body?.title === 'string' ? body.title : '',
    thumbnail: typeof body?.thumbnail_url === 'string' ? body.thumbnail_url : null,
  }
}
