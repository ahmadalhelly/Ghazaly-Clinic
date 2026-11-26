const GRAPH = 'https://graph.facebook.com/v21.0'
const TIMEOUT_MS = 10_000
const PAGE_SIZE = 50
const MAX_PAGES = 6

export type SocialReel = {
  key: string
  platform: 'facebook' | 'instagram'
  caption: string
  permalink: string
  thumbnail: string | null
  publishedAt: string
  views: number | null
}

export type MetaAccount = { pageId: string; pageName: string; instagramId: string | null; instagramUsername: string | null }

export class MetaRejectedError extends Error {}

async function graph<T>(token: string, path: string, fields: string, after?: string): Promise<T> {
  const url = new URL(`${GRAPH}/${path}`)
  url.searchParams.set('fields', fields)
  url.searchParams.set('limit', String(PAGE_SIZE))
  if (after) url.searchParams.set('after', after)
  const response = await fetch(url, {
    headers: { authorization: `Bearer ${token}` },
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (response.status === 400 || response.status === 401 || response.status === 403) throw new MetaRejectedError(path)
  if (!response.ok) throw new Error(`graph ${path}: ${response.status}`)
  return (await response.json()) as T
}

type Listing<T> = { data: T[]; paging?: { cursors?: { after?: string }; next?: string } }

async function graphList<T>(token: string, path: string, fields: string): Promise<T[]> {
  const items: T[] = []
  let after: string | undefined
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const listing = await graph<Listing<T>>(token, path, fields, after)
    items.push(...listing.data)
    after = listing.paging?.next ? listing.paging.cursors?.after : undefined
    if (!after) break
  }
  return items
}

export async function metaAccount(token: string): Promise<MetaAccount> {
  const me = await graph<{ id: string; name?: string; instagram_business_account?: { id: string; username?: string } }>(
    token,
    'me',
    'id,name,instagram_business_account{id,username}',
  )
  return {
    pageId: me.id,
    pageName: me.name ?? '',
    instagramId: me.instagram_business_account?.id ?? null,
    instagramUsername: me.instagram_business_account?.username ?? null,
  }
}

type FacebookReel = {
  id: string
  description?: string
  permalink_url?: string
  created_time: string
  thumbnails?: { data: { uri: string; is_preferred?: boolean }[] }
}

type InstagramMedia = {
  id: string
  caption?: string
  permalink?: string
  thumbnail_url?: string
  media_product_type?: string
  timestamp: string
}

function absolute(permalink: string): string {
  return permalink.startsWith('/') ? `https://www.facebook.com${permalink}` : permalink
}

async function facebookReels(token: string, pageId: string): Promise<SocialReel[]> {
  const data = await graphList<FacebookReel>(token, `${pageId}/video_reels`, 'id,description,permalink_url,created_time,thumbnails{uri,is_preferred}')
  return data.flatMap((reel) => {
    if (!reel.permalink_url) return []
    const thumbnails = reel.thumbnails?.data ?? []
    return [
      {
        key: `facebook:${reel.id}`,
        platform: 'facebook' as const,
        caption: reel.description ?? '',
        permalink: absolute(reel.permalink_url),
        thumbnail: (thumbnails.find((thumb) => thumb.is_preferred) ?? thumbnails[0])?.uri ?? null,
        publishedAt: reel.created_time,
        views: null,
      },
    ]
  })
}

async function instagramReels(token: string, instagramId: string): Promise<SocialReel[]> {
  const data = await graphList<InstagramMedia>(token, `${instagramId}/media`, 'id,caption,permalink,thumbnail_url,media_product_type,timestamp')
  return data.flatMap((media) =>
    media.media_product_type === 'REELS' && media.permalink
      ? [
          {
            key: `instagram:${media.id}`,
            platform: 'instagram' as const,
            caption: media.caption ?? '',
            permalink: media.permalink,
            thumbnail: media.thumbnail_url ?? null,
            publishedAt: media.timestamp,
            views: null,
          },
        ]
      : [],
  )
}

type Metric = { values?: { value?: unknown }[]; total_value?: { value?: unknown } }
type WithMetrics = { id: string; video_insights?: { data?: Metric[] }; insights?: { data?: Metric[] } }

function countOf(metric: Metric | undefined): number | null {
  const value = metric?.total_value?.value ?? metric?.values?.[0]?.value
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

// Views need the insights permission; without it the reels still list, just without counts.
async function viewCounts(token: string, account: MetaAccount): Promise<Map<string, number>> {
  const counts = new Map<string, number>()
  const collect = async (platform: SocialReel['platform'], path: string, fields: string) => {
    const items = await graphList<WithMetrics>(token, path, fields).catch(() => [])
    for (const item of items) {
      const views = countOf((item.video_insights ?? item.insights)?.data?.[0])
      if (views !== null) counts.set(`${platform}:${item.id}`, views)
    }
  }
  await Promise.all([
    collect('facebook', `${account.pageId}/video_reels`, 'id,video_insights.metric(blue_reels_play_count)'),
    account.instagramId ? collect('instagram', `${account.instagramId}/media`, 'id,insights.metric(views)') : undefined,
  ])
  return counts
}

// One page token reads the Facebook page's reels and, when linked, its Instagram business account.
export async function listPageReels(token: string): Promise<SocialReel[]> {
  const account = await metaAccount(token)
  const [facebook, instagram, views] = await Promise.all([
    facebookReels(token, account.pageId),
    account.instagramId ? instagramReels(token, account.instagramId) : Promise.resolve([]),
    viewCounts(token, account),
  ])
  return [...facebook, ...instagram]
    .map((reel) => ({ ...reel, views: views.get(reel.key) ?? null }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
}

// Meta signs video links for a limited time, so they are fetched when a visitor plays the reel.
export async function videoSourceOf(token: string, platform: SocialReel['platform'], id: string): Promise<string | null> {
  if (!/^\d{1,30}$/.test(id)) return null
  if (platform === 'facebook') {
    const video = await graph<{ source?: string }>(token, id, 'source')
    return video.source ?? null
  }
  const media = await graph<{ media_url?: string; media_type?: string }>(token, id, 'media_url,media_type')
  return media.media_type === 'VIDEO' ? (media.media_url ?? null) : null
}
