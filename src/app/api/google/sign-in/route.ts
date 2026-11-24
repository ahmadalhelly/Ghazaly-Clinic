import { loadGoogleSettings } from '@/features/google-account/google-client'
import { getEnv } from '@/lib/env'
import { buildAuthUrl, createPkcePair, GOOGLE_SCOPES } from '@/lib/google/oauth'
import { newStateValue, OAUTH_STATE_COOKIE, OAUTH_STATE_MAX_AGE_SECONDS, sealState } from '@/lib/google/oauth-state'
import { stateCookie } from '@/lib/google/state-cookie'

export async function GET(): Promise<Response> {
  const settings = await loadGoogleSettings()
  if (!settings?.signInEnabled) return new Response(null, { status: 404 })

  const { verifier, challenge } = createPkcePair()
  const state = newStateValue()
  const sealed = sealState({ purpose: 'signIn', state, verifier, issuedAt: Date.now() }, getEnv().PAYLOAD_SECRET)

  return new Response(null, {
    status: 302,
    headers: {
      location: buildAuthUrl(settings.client, { scopes: GOOGLE_SCOPES.signIn, state, challenge }),
      'set-cookie': stateCookie(OAUTH_STATE_COOKIE, sealed, OAUTH_STATE_MAX_AGE_SECONDS),
      'cache-control': 'no-store',
    },
  })
}
