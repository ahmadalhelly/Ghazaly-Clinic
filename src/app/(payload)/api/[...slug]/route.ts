import config from '@payload-config'
import { REST_DELETE, REST_GET, REST_OPTIONS, REST_PATCH, REST_POST, REST_PUT } from '@payloadcms/next/routes'
import { getPayload } from 'payload'
import { z } from 'zod'

import { recordPasswordLogin } from '@/features/login-events/record-login-event'

type Context = { params: Promise<{ slug: string[] }> }

const loginBody = z.object({ email: z.string().max(200) })

const restPost = REST_POST(config)

// The admin form sends multipart data with the fields as JSON in `_payload`; API clients send plain JSON.
async function readEmail(request: Request): Promise<string | null> {
  try {
    const copy = request.clone()
    const body = (copy.headers.get('content-type') ?? '').includes('multipart/form-data')
      ? JSON.parse(String((await copy.formData()).get('_payload') ?? '{}'))
      : await copy.json()
    const parsed = loginBody.safeParse(body)
    return parsed.success ? parsed.data.email : null
  } catch {
    return null
  }
}

// Payload has no hook for failed sign-ins, so every password attempt is recorded here around its own handler.
export async function POST(request: Request, context: Context): Promise<Response> {
  const { slug } = await context.params
  if (slug.join('/') !== 'users/login') return restPost(request, context)

  const email = await readEmail(request)
  const response = await restPost(request, context)
  if (email) await recordPasswordLogin(await getPayload({ config }), request.headers, email, response.ok)
  return response
}

export const GET = REST_GET(config)
export const DELETE = REST_DELETE(config)
export const PATCH = REST_PATCH(config)
export const PUT = REST_PUT(config)
export const OPTIONS = REST_OPTIONS(config)
