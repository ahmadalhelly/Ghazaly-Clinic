import config from '@payload-config'
import { getPayload } from 'payload'
import { z } from 'zod'

import { verifiedStaff } from '@/features/two-factor/two-factor-service'

type Context = { params: Promise<{ id: string }> }

const memberId = z.coerce.number().int().positive()

// Team photos are for the team only, so they are served behind the same sign-in as the panel.
export async function GET(request: Request, context: Context): Promise<Response> {
  const parsed = memberId.safeParse((await context.params).id)
  if (!parsed.success) return new Response('Not found', { status: 404 })
  const payload = await getPayload({ config })
  if (!(await verifiedStaff(payload, request.headers))) return new Response('Forbidden', { status: 403 })

  const member = await payload.findByID({
    collection: 'users',
    id: parsed.data,
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
    select: { photo: true },
  })
  if (!member?.photo) return new Response('Not found', { status: 404 })

  return new Response(new Uint8Array(Buffer.from(member.photo, 'base64')), {
    headers: {
      'content-type': 'image/webp',
      'cache-control': 'private, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'",
    },
  })
}
