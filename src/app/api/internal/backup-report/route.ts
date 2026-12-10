import config from '@payload-config'
import { getPayload } from 'payload'
import { z } from 'zod'

import { getEnv } from '@/lib/env'
import { matchesSecret, readJsonBody } from '@/lib/shared-secret'

const report = z
  .object({
    status: z.enum(['succeeded', 'failed']),
    startedAt: z.string().datetime({ offset: true }),
    finishedAt: z.string().datetime({ offset: true }),
    sizeBytes: z.number().int().nonnegative().optional(),
    error: z.string().max(300).optional(),
  })
  .strict()

// deploy/backup.sh posts here after the nightly run so the dashboard can show whether it worked.
export async function POST(request: Request): Promise<Response> {
  const secret = getEnv().BACKUP_REPORT_SECRET
  if (!secret) return new Response(null, { status: 404 })
  if (!matchesSecret(request.headers.get('x-backup-secret'), secret)) return new Response(null, { status: 401 })

  const read = await readJsonBody(request, 2_048)
  if (!read.ok) return new Response(null, { status: read.status })
  const parsed = report.safeParse(read.body)
  if (!parsed.success) return new Response(null, { status: 422 })

  const payload = await getPayload({ config })
  await payload.create({
    collection: 'backup-runs',
    data: { kind: 'daily', destination: 'السيرفر + Google Drive (rclone)', ...parsed.data },
    overrideAccess: true,
  })
  return new Response(null, { status: 204 })
}
