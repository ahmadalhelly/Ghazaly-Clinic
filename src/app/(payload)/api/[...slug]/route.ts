import config from '@payload-config'
import { REST_DELETE, REST_GET, REST_OPTIONS, REST_PATCH, REST_POST, REST_PUT } from '@payloadcms/next/routes'
import { getPayload, type Payload } from 'payload'
import { z } from 'zod'

import { recordLoginEvent, recordPasswordLogin } from '@/features/login-events/record-login-event'
import { getEnv } from '@/lib/env'
import { alertAccountLocked, alertPasswordReset } from '@/payload/alerts/credential-alerts'
import { createFailureLimiter } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'
import { hasMalformedId } from '@/lib/rest-path'

type Context = { params: Promise<{ slug: string[] }> }

const loginBody = z.object({ email: z.string().max(200) })

const restPost = REST_POST(config)

// Payload's own lockout is per account, so anyone who knew an email could keep its owner locked out.
// Wrong passwords are counted per device and account instead, with a looser cap per account across devices.
const FIFTEEN_MINUTES = 15 * 60 * 1000
const perDevice = createFailureLimiter({ limit: 5, windowMs: FIFTEEN_MINUTES })
const perAccount = createFailureLimiter({ limit: 30, windowMs: FIFTEEN_MINUTES })

const tooManyAttempts = () =>
  Response.json({ errors: [{ message: 'محاولات كتير غلط. استنى ربع ساعة أو ادخل بحساب جوجل.' }] }, { status: 429, headers: { 'retry-after': '900' } })

type Handler = (request: Request, context: Context) => Promise<Response>

function plainIdsOnly(handler: Handler): Handler {
  return async (request, context) => {
    if (hasMalformedId((await context.params).slug)) return Response.json({ errors: [{ message: 'Not Found' }] }, { status: 404 })
    return handler(request, context)
  }
}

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
// The first account becomes the owner, so on an empty database it must not go to whoever gets there first.
async function firstRegister(request: Request, context: Context): Promise<Response> {
  const allowed = getEnv().FIRST_OWNER_EMAIL
  const email = (await readEmail(request))?.trim().toLowerCase()
  if (!allowed || email !== allowed) return Response.json({ errors: [{ message: 'إنشاء أول حساب مقفول على السيرفر ده.' }] }, { status: 403 })
  return restPost(request, context)
}

// The server sends no email, so a reset link comes from the team page instead of a form anyone can submit.
const noSelfServiceReset = () =>
  Response.json({ errors: [{ message: 'كلّم المالك أو مسؤول الفريق يبعتلك رابط تغيير كلمة السر من صفحة الفريق.' }] }, { status: 403 })

async function resetPassword(request: Request, context: Context): Promise<Response> {
  const response = await restPost(request, context)
  if (!response.ok) return response
  const body = (await response
    .clone()
    .json()
    .catch(() => null)) as { user?: { id?: unknown; name?: unknown } } | null
  const { id, name } = body?.user ?? {}
  if (typeof id === 'number' && typeof name === 'string') await alertPasswordReset(await getPayload({ config }), { id, name })
  return response
}

// Only real accounts reach the bell, so made-up emails can't be used to flood it.
async function alertLockedAccount(payload: Payload, email: string): Promise<void> {
  const { docs } = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    select: { name: true },
  })
  if (docs[0]) await alertAccountLocked(payload, docs[0], 'password')
}

async function post(request: Request, context: Context): Promise<Response> {
  const path = (await context.params).slug.join('/')
  if (path === 'users/first-register') return firstRegister(request, context)
  if (path === 'users/forgot-password') return noSelfServiceReset()
  if (path === 'users/reset-password') return resetPassword(request, context)
  if (path !== 'users/login') return restPost(request, context)

  const email = (await readEmail(request))?.trim().toLowerCase()
  if (!email) return Response.json({ errors: [{ message: 'اكتب الإيميل وكلمة السر' }] }, { status: 400 })

  const device = `${clientIp(request.headers)}:${email}`
  const payload = await getPayload({ config })
  if (perDevice.blocked(device) || perAccount.blocked(email)) {
    await recordLoginEvent(payload, request.headers, { outcome: 'locked', email, method: 'password' })
    return tooManyAttempts()
  }

  const response = await restPost(request, context)
  if (response.ok) {
    perDevice.succeeded(device)
  } else {
    perDevice.failed(device)
    perAccount.failed(email)
    if (perAccount.blocked(email)) await alertLockedAccount(payload, email)
  }
  await recordPasswordLogin(payload, request.headers, email, response.ok)
  return response
}

export const POST = plainIdsOnly(post)
export const GET = plainIdsOnly(REST_GET(config))
export const DELETE = plainIdsOnly(REST_DELETE(config))
export const PATCH = plainIdsOnly(REST_PATCH(config))
export const PUT = plainIdsOnly(REST_PUT(config))
export const OPTIONS = REST_OPTIONS(config)
