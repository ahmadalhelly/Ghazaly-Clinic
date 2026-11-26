import { reelVideoUrl } from '@/features/reels/reel-video'
import { createRateLimiter } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'

const rateLimit = createRateLimiter({ limit: 120, windowMs: 60_000 })

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!rateLimit(clientIp(request.headers))) return new Response(null, { status: 429 })
  const { id } = await params
  if (!/^\d{1,12}$/.test(id)) return new Response(null, { status: 404 })
  const url = await reelVideoUrl(Number(id))
  if (!url) return new Response(null, { status: 404 })
  return new Response(null, { status: 302, headers: { location: url, 'cache-control': 'private, max-age=600', 'referrer-policy': 'no-referrer' } })
}
