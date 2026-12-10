import payloadConfig from '@payload-config'
import { NextResponse, type NextRequest } from 'next/server'
import { getPayload } from 'payload'

import { getMaintenanceState } from '@/features/maintenance/load-maintenance-state'
import { isMaintenanceActive } from '@/features/maintenance/maintenance-state'
import { contentSecurityPolicy, createNonce } from '@/lib/csp'
import { isProduction } from '@/lib/env'

// These pages stay reachable during maintenance: the notice itself, consent links sent to patients, and team invites.
const ALWAYS_OPEN = /^\/(maintenance|consent|join)(\/|$)/

async function isStaff(request: NextRequest): Promise<boolean> {
  if (!request.cookies.has('payload-token')) return false
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers: request.headers })
  return user?.collection === 'users'
}

async function showMaintenance(request: NextRequest): Promise<boolean> {
  if (ALWAYS_OPEN.test(request.nextUrl.pathname)) return false
  return isMaintenanceActive(await getMaintenanceState()) && !(await isStaff(request))
}

export async function proxy(request: NextRequest) {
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
  matcher: ['/((?!admin|api|_next|favicon.ico|robots.txt|.*\\.[a-z0-9]+$).*)'],
}
