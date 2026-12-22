import { GRAPH } from '../social/meta'

export type CheckOutcome = 'ok' | 'rejected' | 'unreachable'

const TIMEOUT_MS = 8_000

async function probe(url: string, init: RequestInit, accept: (response: Response) => Promise<boolean>): Promise<CheckOutcome> {
  try {
    const response = await fetch(url, { ...init, redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (response.status >= 500) return 'unreachable'
    return (await accept(response)) ? 'ok' : 'rejected'
  } catch {
    return 'unreachable'
  }
}

export function checkCloudflareToken(token: string): Promise<CheckOutcome> {
  return probe('https://api.cloudflare.com/client/v4/user/tokens/verify', { headers: { authorization: `Bearer ${token}` } }, async (response) => {
    const body = (await response.json().catch(() => null)) as { success?: boolean; result?: { status?: string } } | null
    return response.ok && body?.success === true && body.result?.status === 'active'
  })
}

export function checkPaymobKey(apiKey: string): Promise<CheckOutcome> {
  return probe(
    'https://accept.paymob.com/api/auth/tokens',
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ api_key: apiKey }) },
    async (response) => response.ok,
  )
}

export function checkMetaPixel(pixelId: string, accessToken: string): Promise<CheckOutcome> {
  if (!/^\d{6,20}$/.test(pixelId)) return Promise.resolve('rejected')
  const url = new URL(`${GRAPH}/${pixelId}`)
  url.searchParams.set('fields', 'id')
  return probe(url.toString(), { headers: { authorization: `Bearer ${accessToken}` } }, async (response) => response.ok)
}
