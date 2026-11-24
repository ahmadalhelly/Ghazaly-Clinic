import { timingSafeEqual } from 'node:crypto'

import config from '@payload-config'
import { getPayload } from 'payload'
import { z } from 'zod'

import { getEnv } from '@/lib/env'

const report = z
  .object({
    status: z.enum(['succeeded', 'failed']),
    startedAt: z.string().datetime({ offset: true }),
    finishedAt: z.string().datetime({ offset: true }),
    sizeBytes: z.number().int().nonnegative().optional(),
    error: z.string().max(300).optional(),
  })
  .strict()

function authorized(header: string | null, secret: string): boolean {
  const given = Buffer.from(header ?? '')
  const expected = Buffer.from(secret)
  return given.length === expected.length && timingSafeEqual(given, expected)
}

// deploy/backup.sh posts here after the nightly run so the dashboard can show whether it worked.
export async function POST(request: Request): Promise<Response> {
  const secret = getEnv().BACKUP_REPORT_SECRET
  if (!secret) return new Response(null, { status: 404 })
  if (!authorized(request.headers.get('x-backup-secret'), secret)) return new Response(null, { status: 401 })

  const raw = await request.text()
  if (raw.length > 2_048) return new Response(null, { status: 413 })
  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return new Response(null, { status: 400 })
  }
  const parsed = report.safeParse(body)
  if (!parsed.success) return new Response(null, { status: 422 })

  const payload = await getPayload({ config })
  await payload.create({
    collection: 'backup-runs',
    data: { kind: 'daily', destination: 'السيرفر + Google Drive (rclone)', ...parsed.data },
    overrideAccess: true,
  })
  return new Response(null, { status: 204 })
}
