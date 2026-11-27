import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const FINGERPRINT = Array.from({ length: 32 }, () => 'ab').join(':')

async function assetLinks(): Promise<Response> {
  const { GET } = await import('@/app/.well-known/assetlinks.json/route')
  return GET()
}

describe('assetlinks.json', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('DATABASE_URL', 'postgres://u:p@localhost:5432/db')
    vi.stubEnv('PAYLOAD_SECRET', 'a-payload-secret-that-is-long-enough')
    vi.stubEnv('SITE_URL', 'https://example.com')
    vi.stubEnv('NOTION_SCHEDULE_DATA_SOURCE_ID', '00000000-0000-4000-8000-000000000000')
    vi.stubEnv('NOTION_CLOSURES_DATA_SOURCE_ID', '00000000-0000-4000-8000-000000000000')
    vi.stubEnv('NOTION_PRICES_DATA_SOURCE_ID', '00000000-0000-4000-8000-000000000000')
  })
  afterEach(() => vi.unstubAllEnvs())

  it('is hidden until the signing key is configured', async () => {
    expect((await assetLinks()).status).toBe(404)
  })

  it('ignores a malformed fingerprint instead of breaking the site', async () => {
    vi.stubEnv('ANDROID_CERT_SHA256', 'not-a-fingerprint')
    expect((await assetLinks()).status).toBe(404)
  })

  it('publishes normalised fingerprints for the app package', async () => {
    vi.stubEnv('ANDROID_CERT_SHA256', ` ${FINGERPRINT} ,${FINGERPRINT.toUpperCase()}`)
    const [statement] = await (await assetLinks()).json()
    expect(statement.target.package_name).toBe('com.ghazalyclinics.app')
    expect(statement.target.sha256_cert_fingerprints).toEqual([FINGERPRINT.toUpperCase(), FINGERPRINT.toUpperCase()])
  })
})
