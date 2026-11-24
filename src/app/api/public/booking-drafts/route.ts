import config from '@payload-config'
import { getPayload } from 'payload'

import { bookingDraftSchema, normalizePhone } from '@/features/booking/booking-draft-schema'
import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'
import { createRateLimiter } from '@/lib/rate-limit'
import { clientIp, isSameOrigin } from '@/lib/request'

const MAX_BODY_BYTES = 2_048
const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000
const rateLimit = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 })

const reply = (status: number) => new Response(null, { status })

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request.headers, getEnv().SITE_URL)) return reply(403)
  if (!rateLimit(clientIp(request.headers))) return reply(429)

  const raw = await request.text()
  if (raw.length > MAX_BODY_BYTES) return reply(413)

  let body: unknown
  try {
    body = JSON.parse(raw)
  } catch {
    return reply(400)
  }
  const parsed = bookingDraftSchema.safeParse(body)
  if (!parsed.success) return reply(422)

  const draft = parsed.data
  const phone = normalizePhone(draft.phone)
  const payload = await getPayload({ config })

  const existing = await payload.find({
    collection: 'booking-drafts',
    where: {
      or: [
        { draftKey: { equals: draft.draftKey } },
        { and: [{ phone: { equals: phone } }, { createdAt: { greater_than: new Date(Date.now() - DUPLICATE_WINDOW_MS).toISOString() } }] },
      ],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const match = existing.docs[0]

  const fields = {
    phone,
    patientName: draft.patientName,
    branch: draft.branch,
    procedure: draft.procedure,
    utm: { source: draft.utmSource, campaign: draft.utmCampaign },
  }

  try {
    if (!match) {
      await payload.create({ collection: 'booking-drafts', data: { draftKey: draft.draftKey, status: 'open', ...fields }, overrideAccess: true })
    } else if (match.status === 'open' && match.draftKey === draft.draftKey) {
      await payload.update({ collection: 'booking-drafts', id: match.id, data: fields, overrideAccess: true })
    }
  } catch (error) {
    logger.error('booking draft not saved', { error: String(error) })
    return reply(500)
  }
  return reply(204)
}
