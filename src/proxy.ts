import payloadConfig from '@payload-config'
import { NextResponse, type NextRequest } from 'next/server'
import { getPayload, type PayloadRequest } from 'payload'

import { getMaintenanceState } from '@/features/maintenance/load-maintenance-state'
import { isMaintenanceActive } from '@/features/maintenance/maintenance-state'
import { endSessions, gateFor } from '@/features/two-factor/two-factor-service'
import { contentSecurityPolicy, createNonce } from '@/lib/csp'
import { isProduction } from '@/lib/env'
import { renewedSessionCookie } from '@/payload/auth/renew-session'

// These pages stay reachable during maintenance: the notice itself, consent links sent to patients, team invites and the second sign-in step.
const ALWAYS_OPEN = /^\/(maintenance|consent|join|two-factor)(\/|$)/

const STAFF_AREA = /^\/(admin|api)(\/|$)/

const STATIC_FILE = /\.[a-z0-9]+$/i

// Reachable before the second step: signing in and out, and everything the public site needs.
const BEFORE_SECOND_STEP =
  /^\/(admin\/(login|logout|forgot|reset)|api\/(users\/(login|logout|me|refresh-token)|public|internal|google|media\/file))(\/|$)/

async function signedInStaff(request: NextRequest): Promise<PayloadRequest['user']> {
  if (!request.cookies.has('payload-token') && !request.headers.has('authorization')) return null
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers: request.headers })
  return user?.collection === 'users' ? user : null
}

// Next reads the policy from the request to put the nonce on its own script tags.
function withPolicy(request: NextRequest): { policy: string; headers: Headers } {
  const policy = contentSecurityPolicy(createNonce(), isProduction())
  const headers = new Headers(request.headers)
  headers.set('content-security-policy', policy)
  return { policy, headers }
}

// API answers are JSON and files, so only pages carry the policy.
function pass(request: NextRequest, setCookie?: string | null): NextResponse {
  const page = request.nextUrl.pathname.startsWith('/api') ? null : withPolicy(request)
  const response = page ? NextResponse.next({ request: { headers: page.headers } }) : NextResponse.next()
  if (page) response.headers.set('Content-Security-Policy', page.policy)
  if (setCookie) response.headers.append('set-cookie', setCookie)
  return response
}

const FORGOT_PAGE = /^\/admin\/forgot\/?$/

async function guardStaffArea(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl
  // No email goes out from this server, so the page that promises one would leave people waiting.
  if (FORGOT_PAGE.test(pathname)) return NextResponse.redirect(new URL('/admin/login?reset=team', request.url))
  if (BEFORE_SECOND_STEP.test(pathname)) return pass(request)
  const user = await signedInStaff(request)
  if (!user) return pass(request)

  const payload = await getPayload({ config: payloadConfig })
  const gate = await gateFor(payload, user as Parameters<typeof gateFor>[1])
  if (gate === 'open') return pass(request, await renewedSessionCookie(payload, user, request.cookies.get('payload-token')?.value))
  // A background request is only refused: signing out there would leave the next page with nobody to explain it to.
  if (gate === 'ended' && !pathname.startsWith('/api')) {
    await endSessions(payload, user.id)
    return NextResponse.redirect(new URL('/admin/login?ended=1', request.url), { headers: { 'cache-control': 'no-store' } })
  }
  if (pathname.startsWith('/api')) {
    return NextResponse.json(
      { errors: [{ message: gate === 'ended' ? 'مدة الحساب خلصت' : 'كمّل التحقق بخطوتين الأول' }] },
      { status: 401, headers: { 'cache-control': 'no-store' } },
    )
  }
  const target = new URL('/two-factor', request.url)
  target.searchParams.set('next', `${pathname}${search}`)
  return NextResponse.redirect(target, { headers: { 'cache-control': 'no-store' } })
}

async function showMaintenance(request: NextRequest): Promise<boolean> {
  if (ALWAYS_OPEN.test(request.nextUrl.pathname)) return false
  return isMaintenanceActive(await getMaintenanceState()) && !(await signedInStaff(request))
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (STAFF_AREA.test(pathname)) return guardStaffArea(request)
  if (STATIC_FILE.test(pathname)) return NextResponse.next()
  if (!(await showMaintenance(request))) return pass(request)

  const { policy, headers } = withPolicy(request)
  // 503 + Retry-After tells search engines the outage is temporary, so rankings are kept.
  const response = NextResponse.rewrite(new URL('/maintenance', request.url), { status: 503, request: { headers } })
  response.headers.set('Retry-After', '3600')
  response.headers.set('Cache-Control', 'no-store')
  response.headers.set('Content-Security-Policy', policy)
  return response
}

// Uploads skip the proxy: it buffers request bodies and cuts them at 10 MB, which broke every video upload.
// Payload's own access rules still demand the second step there (access/second-step.ts).
export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/media(?:/|$)).*)'],
}
