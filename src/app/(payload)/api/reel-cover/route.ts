import config from '@payload-config'
import { getPayload } from 'payload'

import { verifiedStaff } from '@/features/two-factor/two-factor-service'
import { fetchRemoteFile, IMAGE, isAllowedMediaUrl } from '@/lib/social/remote-file'
import { can } from '@/payload/access/permissions'

// The dashboard's CSP only allows same-origin images, so platform covers shown before import pass through here.
export async function GET(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const user = await verifiedStaff(payload, request.headers)
  if (!can(user, 'content')) return new Response('Forbidden', { status: 403 })

  const target = new URL(request.url).searchParams.get('u') ?? ''
  if (!isAllowedMediaUrl(target)) return new Response('Not allowed', { status: 400 })
  const image = await fetchRemoteFile(target, IMAGE)
  if (!image) return new Response('Not found', { status: 404 })

  return new Response(new Uint8Array(image.data), {
    headers: {
      'content-type': image.mimetype,
      'cache-control': 'private, max-age=3600',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'none'",
    },
  })
}
