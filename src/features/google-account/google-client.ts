import config from '@payload-config'
import { getPayload } from 'payload'

import { getEnv } from '@/lib/env'
import { GOOGLE_CALLBACK_PATH, type GoogleClient } from '@/lib/google/oauth'

export type GoogleSettings = { client: GoogleClient; signInEnabled: boolean }

export async function loadGoogleSettings(): Promise<GoogleSettings | null> {
  const payload = await getPayload({ config })
  const integrations = await payload.findGlobal({
    slug: 'integrations',
    depth: 0,
    overrideAccess: true,
    context: { revealSecrets: true },
  })
  const clientId = integrations.googleClientId?.trim()
  const clientSecret = integrations.googleClientSecret?.trim()
  if (!clientId || !clientSecret) return null
  return {
    client: { clientId, clientSecret, redirectUri: new URL(GOOGLE_CALLBACK_PATH, getEnv().SITE_URL).toString() },
    signInEnabled: integrations.googleSignInEnabled === true,
  }
}
