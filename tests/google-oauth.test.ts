import { describe, expect, it } from 'vitest'

import { buildAuthUrl, createPkcePair, GOOGLE_SCOPES } from '@/lib/google/oauth'
import { newStateValue, openState, sealState, type OAuthState } from '@/lib/google/oauth-state'

const SECRET = 'a-payload-secret-that-is-long-enough'
const client = { clientId: 'id.apps.googleusercontent.com', clientSecret: 'x', redirectUri: 'https://ghazalyclinics.com/api/google/callback' }

const state = (overrides: Partial<OAuthState> = {}): OAuthState => ({
  purpose: 'signIn',
  state: newStateValue(),
  verifier: createPkcePair().verifier,
  issuedAt: Date.now(),
  ...overrides,
})

describe('oauth state cookie', () => {
  it('opens what it sealed', () => {
    const sealed = state()
    expect(openState(sealState(sealed, SECRET), SECRET)).toEqual(sealed)
  })

  it('rejects a tampered, foreign or stale cookie', () => {
    const sealed = sealState(state(), SECRET)
    const [body, signature] = sealed.split('.')
    const forged = Buffer.from(JSON.stringify({ ...state(), purpose: 'driveBackup' })).toString('base64url')
    expect(openState(`${forged}.${signature}`, SECRET)).toBeNull()
    expect(openState(`${body}.${signature}`, `${SECRET}-other`)).toBeNull()
    expect(openState(sealState(state({ issuedAt: Date.now() - 11 * 60_000 }), SECRET), SECRET)).toBeNull()
    expect(openState(undefined, SECRET)).toBeNull()
  })
})

describe('buildAuthUrl', () => {
  it('asks for an account choice with PKCE and only the needed scopes', () => {
    const { challenge } = createPkcePair()
    const url = new URL(buildAuthUrl(client, { scopes: GOOGLE_SCOPES.driveBackup, state: 's', challenge }))
    expect(url.searchParams.get('code_challenge_method')).toBe('S256')
    expect(url.searchParams.get('prompt')).toBe('select_account')
    expect(url.searchParams.get('access_type')).toBe('online')
    expect(url.searchParams.get('scope')).toBe('openid email https://www.googleapis.com/auth/drive.file')
  })
})
