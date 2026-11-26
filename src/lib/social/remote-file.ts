const MEDIA_HOSTS = ['fbcdn.net', 'cdninstagram.com', 'ytimg.com', 'tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokcdn-eu.com']
const MAX_REDIRECTS = 3
const TIMEOUT_MS = 60_000

export type RemoteFile = { data: Buffer; mimetype: string }

type Kind = { types: ReadonlySet<string>; maxBytes: number }

export const IMAGE: Kind = { types: new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']), maxBytes: 8 * 1024 * 1024 }
export const VIDEO: Kind = { types: new Set(['video/mp4']), maxBytes: 100 * 1024 * 1024 }

// Files come from platform CDNs only, so a crafted link can never make the server fetch an internal address.
export function isAllowedMediaUrl(raw: string): boolean {
  try {
    const url = new URL(raw)
    const host = url.hostname.toLowerCase()
    return url.protocol === 'https:' && !url.port && MEDIA_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`))
  } catch {
    return false
  }
}

async function readCapped(response: Response, maxBytes: number): Promise<Buffer | null> {
  if (!response.body) return null
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > maxBytes) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return total > 0 ? Buffer.concat(chunks) : null
}

export async function fetchRemoteFile(raw: string, kind: Kind): Promise<RemoteFile | null> {
  let target = raw
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    if (!isAllowedMediaUrl(target)) return null
    const response = await fetch(target, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null)
    if (!response) return null
    const location = response.headers.get('location')
    if (response.status >= 300 && response.status < 400 && location) {
      target = new URL(location, target).toString()
      continue
    }
    const mimetype = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? ''
    if (!response.ok || !kind.types.has(mimetype) || Number(response.headers.get('content-length') ?? 0) > kind.maxBytes) return null
    const data = await readCapped(response, kind.maxBytes)
    return data ? { data, mimetype } : null
  }
  return null
}
