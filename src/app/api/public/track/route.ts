import { trackVisit } from '@/features/visits/track'
import { getEnv } from '@/lib/env'
import { createRateLimiter } from '@/lib/rate-limit'
import { clientIp, isSameOrigin } from '@/lib/request'

const MAX_BODY_BYTES = 2_048
const rateLimit = createRateLimiter({ limit: 120, windowMs: 60_000 })

const reply = (status: number) => new Response(null, { status })

export async function POST(request: Request): Promise<Response> {
  const { SITE_URL } = getEnv()
  if (!isSameOrigin(request.headers, SITE_URL)) return reply(403)
  const ip = clientIp(request.headers)
  if (!rateLimit(ip)) return reply(429)

  const raw = await request.text()
  if (raw.length > MAX_BODY_BYTES) return reply(413)
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return reply(400)
  }

  const isStaff = /(?:^|;\s*)payload-token=/.test(request.headers.get('cookie') ?? '')
  const outcome = await trackVisit(body, { headers: request.headers, ip, isStaff, siteHost: new URL(SITE_URL).hostname })
  return reply(outcome === 'invalid' ? 422 : 204)
}
