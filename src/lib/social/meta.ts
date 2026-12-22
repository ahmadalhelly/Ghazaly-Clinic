export const GRAPH = 'https://graph.facebook.com/v24.0'
const TIMEOUT_MS = 10_000
const PAGE_SIZE = 50
const MAX_PAGES = 6
const VIEWS_FOR_NEWEST = 60
const VIEWS_PARALLEL = 6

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

export class MetaRejectedError extends Error {
  constructor(
    path: string,
    readonly code: number | null,
    readonly reason: string | null = null,
  ) {
    super(path)
  }

  get missingPermission(): boolean {
    return this.code === 10 || (this.code !== null && this.code >= 200 && this.code < 300)
  }
}

async function rejection(path: string, response: Response): Promise<MetaRejectedError> {
  const body = (await response.json().catch(() => null)) as { error?: { code?: unknown; message?: unknown } } | null
  const code = typeof body?.error?.code === 'number' ? body.error.code : null
  const reason = typeof body?.error?.message === 'string' ? body.error.message.slice(0, 200) : null
  return new MetaRejectedError(path, code, reason)
}

export async function graphGet<T>(token: string, path: string, params: Record<string, string>): Promise<T> {
  const url = new URL(`${GRAPH}/${path}`)
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value)
  const response = await fetch(url, {
    headers: { authorization: `Bearer ${token}` },
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (response.status === 400 || response.status === 401 || response.status === 403) {
    throw await rejection(path, response)
  }
  if (!response.ok) throw new Error(`graph ${path}: ${response.status}`)
  return (await response.json()) as T
}

function graph<T>(token: string, path: string, fields: string, after?: string): Promise<T> {
  return graphGet<T>(token, path, { fields, limit: String(PAGE_SIZE), ...(after ? { after } : {}) })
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

function countOf(metric: Metric | undefined): number | null {
  const value = metric?.total_value?.value ?? metric?.values?.[0]?.value
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

// Meta has renamed the reel play metrics more than once, so Facebook is asked for every insight and the known names are tried in order.
const FACEBOOK_PLAY_METRICS = ['blue_reels_play_count', 'fb_reels_total_plays', 'post_video_views', 'total_video_views']

type Insights = { data?: (Metric & { name?: string })[] }

export async function reelViews(token: string, platform: SocialReel['platform'], id: string): Promise<number | null> {
  if (!/^\d{1,30}$/.test(id)) return null
  if (platform === 'instagram') {
    const insights = await graphGet<Insights>(token, `${id}/insights`, { metric: 'views' })
    return countOf(insights.data?.[0])
  }
  const insights = await graphGet<Insights>(token, `${id}/video_insights`, {})
  for (const name of FACEBOOK_PLAY_METRICS) {
    const count = countOf(insights.data?.find((metric) => metric.name === name))
    if (count !== null) return count
  }
  return null
}

export type ViewsProblem = { platform: SocialReel['platform']; missingPermission: boolean; reason: string | null }

export type PageReelsListing = { reels: SocialReel[]; viewsProblems: ViewsProblem[] }

// Views come from one insights call per reel, so only the newest reels are counted; the first refusal per platform stops that platform.
async function withViews(token: string, reels: SocialReel[]): Promise<PageReelsListing> {
  const problems = new Map<SocialReel['platform'], ViewsProblem>()
  const counted = reels.slice(0, VIEWS_FOR_NEWEST)
  let next = 0
  const worker = async () => {
    while (next < counted.length) {
      const reel = counted[next++]
      if (!reel || problems.has(reel.platform)) continue
      try {
        reel.views = await reelViews(token, reel.platform, reel.key.slice(reel.platform.length + 1))
      } catch (error) {
        if (error instanceof MetaRejectedError)
          problems.set(reel.platform, { platform: reel.platform, missingPermission: error.missingPermission, reason: error.reason })
      }
    }
  }
  await Promise.all(Array.from({ length: VIEWS_PARALLEL }, worker))
  return { reels, viewsProblems: [...problems.values()] }
}

// One page token reads the Facebook page's reels and, when linked, its Instagram business account.
export async function listPageReels(token: string): Promise<PageReelsListing> {
  const account = await metaAccount(token)
  const [facebook, instagram] = await Promise.all([
    facebookReels(token, account.pageId),
    account.instagramId ? instagramReels(token, account.instagramId) : Promise.resolve([]),
  ])
  return withViews(
    token,
    [...facebook, ...instagram].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
  )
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
