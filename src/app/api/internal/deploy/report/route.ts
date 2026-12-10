import config from '@payload-config'
import { getPayload } from 'payload'
import { z } from 'zod'

import { finishDeployment } from '@/features/site-update/deploy-queue'
import { getEnv } from '@/lib/env'
import { matchesSecret, readJsonBody } from '@/lib/shared-secret'

const report = z
  .object({
    id: z.number().int().positive(),
    status: z.enum(['succeeded', 'failed']),
    error: z.string().max(300).optional(),
  })
  .strict()

export async function POST(request: Request): Promise<Response> {
  const secret = getEnv().DEPLOY_AGENT_SECRET
  if (!secret) return new Response(null, { status: 404 })
  if (!matchesSecret(request.headers.get('x-deploy-secret'), secret)) return new Response(null, { status: 401 })

  const read = await readJsonBody(request, 1_024)
  if (!read.ok) return new Response(null, { status: read.status })
  const parsed = report.safeParse(read.body)
  if (!parsed.success) return new Response(null, { status: 422 })

  const { id, status, error } = parsed.data
  const saved = await finishDeployment(await getPayload({ config }), id, { ok: status === 'succeeded', error })
  return new Response(null, { status: saved ? 204 : 409 })
}
