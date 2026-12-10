import payloadConfig from '@payload-config'
import { NextResponse, type NextRequest } from 'next/server'
import { getPayload, type PayloadRequest } from 'payload'

import { getMaintenanceState } from '@/features/maintenance/load-maintenance-state'
import { isMaintenanceActive } from '@/features/maintenance/maintenance-state'
import { gateFor } from '@/features/two-factor/two-factor-service'
import { contentSecurityPolicy, createNonce } from '@/lib/csp'
import { isProduction } from '@/lib/env'

// These pages stay reachable during maintenance: the notice itself, consent links sent to patients, team invites and the second sign-in step.
const ALWAYS_OPEN = /^\/(maintenance|consent|join|two-factor)(\/|$)/

const STAFF_AREA = /^\/(admin|api)(\/|$)/

// Reachable before the second step: signing in and out, and everything the public site needs.
const BEFORE_SECOND_STEP = /^\/(admin\/(login|logout|forgot|reset)|api\/(users\/(login|logout|me|refresh-token)|public|internal|google|media\/file))(\/|$)/

async function signedInStaff(request: NextRequest): Promise<PayloadRequest['user']> {
  if (!request.cookies.has('payload-token') && !request.headers.has('authorization')) return null
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers: request.headers })
  return user?.collection === 'users' ? user : null
}

async function guardStaffArea(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl
  if (BEFORE_SECOND_STEP.test(pathname)) return NextResponse.next()
  const user = await signedInStaff(request)
  if (!user) return NextResponse.next()

  const gate = await gateFor(await getPayload({ config: payloadConfig }), user as Parameters<typeof gateFor>[1])
  if (gate === 'open') return NextResponse.next()
  if (pathname.startsWith('/api')) {
    return NextResponse.json({ errors: [{ message: 'كمّل التحقق بخطوتين الأول' }] }, { status: 401, headers: { 'cache-control': 'no-store' } })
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
  if (STAFF_AREA.test(request.nextUrl.pathname)) return guardStaffArea(request)

  const policy = contentSecurityPolicy(createNonce(), isProduction())
  // Next reads the policy from the request to put the nonce on its own script tags.
  const headers = new Headers(request.headers)
  headers.set('content-security-policy', policy)

  let response: NextResponse
  if (await showMaintenance(request)) {
    // 503 + Retry-After tells search engines the outage is temporary, so rankings are kept.
    response = NextResponse.rewrite(new URL('/maintenance', request.url), { status: 503, request: { headers } })
    response.headers.set('Retry-After', '3600')
    response.headers.set('Cache-Control', 'no-store')
  } else {
    response = NextResponse.next({ request: { headers } })
  }
  response.headers.set('Content-Security-Policy', policy)
  return response
}

export const config = {
  matcher: ['/((?!_next|favicon.ico|robots.txt|.*\\.[a-z0-9]+$).*)'],
}
