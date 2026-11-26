const IMAGE_HOSTS = ['fbcdn.net', 'cdninstagram.com', 'ytimg.com', 'tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokcdn-eu.com']
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
const MAX_BYTES = 8 * 1024 * 1024
const MAX_REDIRECTS = 3
const TIMEOUT_MS = 10_000

export type RemoteImage = { data: Buffer; mimetype: string }

// Covers come from platform CDNs only, so a crafted link can never make the server fetch an internal address.
export function isAllowedImageUrl(raw: string): boolean {
  try {
    const url = new URL(raw)
    const host = url.hostname.toLowerCase()
    return url.protocol === 'https:' && !url.port && IMAGE_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))
  } catch {
    return false
  }
}

export async function fetchRemoteImage(raw: string): Promise<RemoteImage | null> {
  let target = raw
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (!isAllowedImageUrl(target)) return null
    const response = await fetch(target, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null)
    if (!response) return null
    const location = response.headers.get('location')
    if (response.status >= 300 && response.status < 400 && location) {
      target = new URL(location, target).toString()
      continue
    }
    const mimetype = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? ''
    const length = Number(response.headers.get('content-length') ?? 0)
    if (!response.ok || !IMAGE_TYPES.has(mimetype) || length > MAX_BYTES) return null
    const data = Buffer.from(await response.arrayBuffer())
    return data.byteLength > 0 && data.byteLength <= MAX_BYTES ? { data, mimetype } : null
  }
  return null
}
