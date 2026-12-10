import config from '@payload-config'
import { getPayload } from 'payload'

import { takeBackupKey } from '@/features/backup/pending-backups'
import { runDriveBackup } from '@/features/backup/run-drive-backup'
import { loadGoogleSettings } from '@/features/google-account/google-client'
import { recordLoginEvent } from '@/features/login-events/record-login-event'
import { getEnv } from '@/lib/env'
import { DRIVE_FILE_SCOPE, exchangeCode } from '@/lib/google/oauth'
import { OAUTH_STATE_COOKIE, openState, sameState } from '@/lib/google/oauth-state'
import { readCookie, stateCookie } from '@/lib/google/state-cookie'
import { logger } from '@/lib/logger'
import { can } from '@/payload/access/permissions'
import { startSessionFor } from '@/payload/auth/start-session'

// The admin cookie is SameSite=Strict, and browsers withhold it for the whole redirect chain that
// started on Google. A page that navigates on its own makes the next request same-site again.
function continueTo(path: string, extraCookies: string[] = []): Response {
  const headers = new Headers({ 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' })
  headers.append('set-cookie', stateCookie(OAUTH_STATE_COOKIE, '', 0))
  for (const cookie of extraCookies) headers.append('set-cookie', cookie)
  const body = `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${path}"><title>…</title>`
  return new Response(body, { status: 200, headers })
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const state = openState(readCookie(request.headers.get('cookie'), OAUTH_STATE_COOKIE), getEnv().PAYLOAD_SECRET)
  const returnedState = url.searchParams.get('state') ?? ''
  const code = url.searchParams.get('code')

  if (!state || !sameState(state.state, returnedState) || !code) {
    return continueTo(state?.purpose === 'driveBackup' ? '/admin/backups?drive=cancelled' : '/admin/login?google=failed')
  }

  const settings = await loadGoogleSettings()
  if (!settings) return continueTo('/admin/login?google=off')

  try {
    const identity = await exchangeCode(settings.client, code, state.verifier)
    const payload = await getPayload({ config })

    if (state.purpose === 'signIn') {
      if (!settings.signInEnabled) return continueTo('/admin/login?google=off')
      const session = await startSessionFor(payload, identity.email)
      await recordLoginEvent(payload, request.headers, { outcome: session ? 'succeeded' : 'googleUnknown', email: identity.email, method: 'google' })
      if (!session) {
        logger.warn('google sign-in refused for unknown account')
        return continueTo('/admin/login?google=unknown')
      }
      return continueTo('/admin', [session.cookie])
    }

    const pending = state.backupId ? takeBackupKey(state.backupId) : null
    if (!pending || !identity.grantedScopes.includes(DRIVE_FILE_SCOPE)) return continueTo('/admin/backups?drive=expired')

    const requester = await payload.findByID({ collection: 'users', id: pending.userId, depth: 1, overrideAccess: true, disableErrors: true })
    if (!requester || !can({ ...requester, collection: 'users' }, 'backups')) return continueTo('/admin/backups?drive=denied')

    void runDriveBackup({ payload, accessToken: identity.accessToken, email: identity.email, key: pending.key, userId: requester.id })
    return continueTo('/admin/backups?drive=started')
  } catch (error) {
    logger.error('google callback failed', { purpose: state.purpose, error: String(error) })
    return continueTo(state.purpose === 'driveBackup' ? '/admin/backups?drive=failed' : '/admin/login?google=failed')
  }
}
