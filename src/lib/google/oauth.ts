import { createHash, randomBytes } from 'node:crypto'

import { z } from 'zod'

export const GOOGLE_CALLBACK_PATH = '/api/google/callback'

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke'
const ISSUERS = new Set(['https://accounts.google.com', 'accounts.google.com'])

export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file'

// drive.file only reaches files this app creates, never the rest of the owner's Drive.
export const GOOGLE_SCOPES = {
  signIn: ['openid', 'email'],
  driveBackup: ['openid', 'email', DRIVE_FILE_SCOPE],
} as const

export type GoogleClient = { clientId: string; clientSecret: string; redirectUri: string }

export type PkcePair = { verifier: string; challenge: string }

export function createPkcePair(): PkcePair {
  const verifier = randomBytes(32).toString('base64url')
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') }
}

export function buildAuthUrl(client: GoogleClient, args: { scopes: readonly string[]; state: string; challenge: string; loginHint?: string }): string {
  const url = new URL(AUTH_URL)
  url.search = new URLSearchParams({
    client_id: client.clientId,
    redirect_uri: client.redirectUri,
    response_type: 'code',
    scope: args.scopes.join(' '),
    state: args.state,
    code_challenge: args.challenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
    access_type: 'online',
    ...(args.loginHint ? { login_hint: args.loginHint } : {}),
  }).toString()
  return url.toString()
}

const tokenResponse = z.object({
  access_token: z.string().min(1),
  id_token: z.string().min(1),
  scope: z.string(),
  expires_in: z.number(),
})

const idTokenClaims = z.object({
  iss: z.string(),
  aud: z.string(),
  exp: z.number(),
  email: z.string().email(),
  email_verified: z.boolean(),
})

export type GoogleIdentity = { email: string; accessToken: string; grantedScopes: string[] }

export async function exchangeCode(client: GoogleClient, code: string, verifier: string): Promise<GoogleIdentity> {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      code_verifier: verifier,
      client_id: client.clientId,
      client_secret: client.clientSecret,
      redirect_uri: client.redirectUri,
      grant_type: 'authorization_code',
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`google token exchange failed: ${response.status}`)
  const tokens = tokenResponse.parse(await response.json())

  // The ID token came straight from Google's token endpoint over TLS with our client secret,
  // which OpenID Connect accepts in place of a signature check. The claims are still checked.
  const [, body] = tokens.id_token.split('.')
  const claims = idTokenClaims.parse(JSON.parse(Buffer.from(body ?? '', 'base64url').toString('utf8')))
  if (!ISSUERS.has(claims.iss) || claims.aud !== client.clientId || claims.exp * 1000 < Date.now() || !claims.email_verified) {
    throw new Error('google id token rejected')
  }

  return { email: claims.email.toLowerCase(), accessToken: tokens.access_token, grantedScopes: tokens.scope.split(' ') }
}

export async function revokeToken(token: string): Promise<void> {
  await fetch(REVOKE_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ token }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => undefined)
}
