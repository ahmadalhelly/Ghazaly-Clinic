import payloadConfig from '@payload-config'
import { NextResponse, type NextRequest } from 'next/server'
import { getPayload } from 'payload'

import { getMaintenanceState } from '@/features/maintenance/load-maintenance-state'
import { isMaintenanceActive } from '@/features/maintenance/maintenance-state'

async function isStaff(request: NextRequest): Promise<boolean> {
  if (!request.cookies.has('payload-token')) return false
  const payload = await getPayload({ config: payloadConfig })
  const { user } = await payload.auth({ headers: request.headers })
  return user?.collection === 'users'
}

export async function proxy(request: NextRequest) {
  const state = await getMaintenanceState()
  if (!isMaintenanceActive(state) || (await isStaff(request))) return NextResponse.next()

  // 503 + Retry-After tells search engines the outage is temporary, so rankings are kept.
  const response = NextResponse.rewrite(new URL('/maintenance', request.url), { status: 503 })
  response.headers.set('Retry-After', '3600')
  response.headers.set('Cache-Control', 'no-store')
  return response
}

export const config = {
  matcher: ['/((?!admin|api|consent|maintenance|_next|favicon.ico|robots.txt|.*\\.[a-z0-9]+$).*)'],
}
