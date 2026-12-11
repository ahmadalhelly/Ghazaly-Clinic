import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { findConsentRequest } from '@/features/consent/consent-service'

type Context = { params: Promise<{ token: string; side: string }> }

const MEDIA_DIR = path.join(process.cwd(), 'media')

// Photos waiting for consent are not public, so the patient sees them through their own link only.
export async function GET(_request: Request, { params }: Context): Promise<Response> {
  const { token, side } = await params
  if (side !== 'before' && side !== 'after') return new Response('Not found', { status: 404 })
  const photo = (await findConsentRequest(token))?.photos[side]
  if (!photo) return new Response('Not found', { status: 404 })

  const data = await readFile(path.join(MEDIA_DIR, path.basename(photo.filename))).catch(() => null)
  if (!data) return new Response('Not found', { status: 404 })
  return new Response(new Uint8Array(data), {
    headers: {
      'content-type': photo.mimeType,
      'cache-control': 'private, no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'content-security-policy': "default-src 'none'",
    },
  })
}
