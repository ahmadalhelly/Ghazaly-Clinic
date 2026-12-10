import { createHash, timingSafeEqual } from 'node:crypto'

const digest = (value: string) => createHash('sha256').update(value).digest()

// Hashing first gives both sides the same length, so neither the value nor its length leaks through timing.
export function matchesSecret(given: string | null, expected: string): boolean {
  return given !== null && given !== '' && timingSafeEqual(digest(given), digest(expected))
}

export async function readJsonBody(request: Request, maxBytes: number): Promise<{ ok: true; body: unknown } | { ok: false; status: 400 | 413 }> {
  const raw = await request.text()
  if (raw.length > maxBytes) return { ok: false, status: 413 }
  try {
    return { ok: true, body: JSON.parse(raw) }
  } catch {
    return { ok: false, status: 400 }
  }
}
