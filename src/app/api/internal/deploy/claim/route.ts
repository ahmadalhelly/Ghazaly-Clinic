import config from '@payload-config'
import { getPayload } from 'payload'

import { announceNewBuild, claimNextDeployment } from '@/features/site-update/deploy-queue'
import { logger } from '@/lib/logger'
import { flagLookAlikeCases } from '@/payload/alerts/case-review'
import { getEnv } from '@/lib/env'
import { matchesSecret } from '@/lib/shared-secret'

// deploy/update.sh asks here every minute. The answer is plain "<id> <sha>" so the script needs no JSON parser.
export async function POST(request: Request): Promise<Response> {
  const secret = getEnv().DEPLOY_AGENT_SECRET
  if (!secret) return new Response(null, { status: 404 })
  if (!matchesSecret(request.headers.get('x-deploy-secret'), secret)) return new Response(null, { status: 401 })

  const payload = await getPayload({ config })
  await announceNewBuild(payload).catch(() => logger.warn('could not check GitHub for a new build'))
  await flagLookAlikeCases(payload).catch(() => logger.warn('could not check bookings for look-alike cases'))
  const next = await claimNextDeployment(payload)
  if (!next) return new Response(null, { status: 204 })
  return new Response(`${next.id} ${next.tag}\n`, { status: 200, headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' } })
}
