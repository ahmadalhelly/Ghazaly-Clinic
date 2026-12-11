import config from '@payload-config'
import { getPayload } from 'payload'

import { bookingDraftSchema } from '@/features/booking/booking-draft-schema'
import { getEnv } from '@/lib/env'
import { createRateLimiter } from '@/lib/rate-limit'
import { clientIp, isSameOrigin } from '@/lib/request'

const rateLimit = createRateLimiter({ limit: 10, windowMs: 10 * 60 * 1000 })

// Called by the booking sheet once the booking is submitted, so Noor never chases a patient who already booked.
export async function DELETE(request: Request, { params }: { params: Promise<{ draftKey: string }> }): Promise<Response> {
  if (!isSameOrigin(request.headers, getEnv().SITE_URL)) return new Response(null, { status: 403 })
  if (!rateLimit(clientIp(request.headers))) return new Response(null, { status: 429 })
  const draftKey = bookingDraftSchema.shape.draftKey.safeParse((await params).draftKey)
  if (!draftKey.success) return new Response(null, { status: 422 })

  const payload = await getPayload({ config })
  await payload.update({
    collection: 'booking-drafts',
    where: { draftKey: { equals: draftKey.data }, status: { equals: 'open' } },
    data: { status: 'booked' },
    overrideAccess: true,
  })
  return new Response(null, { status: 204 })
}
