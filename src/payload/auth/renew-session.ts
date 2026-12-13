import { createLocalReq, refreshOperation, type Payload, type PayloadRequest } from 'payload'
import { generatePayloadCookie } from 'payload/shared'

const RENEW_AFTER_MS = 24 * 60 * 60 * 1000

function issuedAt(token: string): number | null {
  try {
    const claims = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString()) as { iat?: unknown }
    return typeof claims.iat === 'number' ? claims.iat * 1000 : null
  } catch {
    return null
  }
}

// Sessions expire after a month without use rather than a year after sign-in: a device that opens
// the dashboard gets a fresh month at most once a day, so the team still signs in only once per device.
export async function renewedSessionCookie(
  payload: Payload,
  user: NonNullable<PayloadRequest['user']>,
  token: string | undefined,
  now = Date.now(),
): Promise<string | null> {
  const issued = token ? issuedAt(token) : null
  if (issued === null || now - issued < RENEW_AFTER_MS) return null
  const users = payload.collections.users
  const { refreshedToken } = await refreshOperation({ collection: users, req: await createLocalReq({ user }, payload) })
  if (!refreshedToken) return null
  return generatePayloadCookie({ collectionAuthConfig: users.config.auth, cookiePrefix: payload.config.cookiePrefix, token: refreshedToken })
}
