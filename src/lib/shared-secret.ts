import { createHash, timingSafeEqual } from 'node:crypto'

const digest = (value: string) => createHash('sha256').update(value).digest()

// Hashing first gives both sides the same length, so neither the value nor its length leaks through timing.
export function matchesSecret(given: string | null, expected: string): boolean {
  return given !== null && given !== '' && timingSafeEqual(digest(given), digest(expected))
}

async function readCapped(request: Request, maxBytes: number): Promise<string | null> {
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) return null
  if (!request.body) return ''
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > maxBytes) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks).toString('utf8')
}

// Stops reading once the cap is passed, so an oversized body is never held in memory whole.
export async function readJsonBody(request: Request, maxBytes: number): Promise<{ ok: true; body: unknown } | { ok: false; status: 400 | 413 }> {
  const raw = await readCapped(request, maxBytes)
  if (raw === null) return { ok: false, status: 413 }
  try {
    return { ok: true, body: JSON.parse(raw) }
  } catch {
    return { ok: false, status: 400 }
  }
}
