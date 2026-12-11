import { pbkdf2, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(pbkdf2)

// Same formats Payload writes: a prefixed SHA-256 hash for current accounts, and the older 25k-round, 512-byte one.
const FORMATS = [
  { prefix: 'pbkdf2-sha256-100k-v1:', iterations: 100_000, keyLength: 32 },
  { prefix: 'pbkdf2-sha256-v1:', iterations: 600_000, keyLength: 32 },
]
const LEGACY = { prefix: '', iterations: 25_000, keyLength: 512 }

export async function matchesPassword(password: string, stored: { hash?: unknown; salt?: unknown }): Promise<boolean> {
  if (typeof stored.hash !== 'string' || typeof stored.salt !== 'string' || !password) return false
  const hash = stored.hash
  const format = FORMATS.find((entry) => hash.startsWith(entry.prefix)) ?? LEGACY
  const expected = Buffer.from(hash.slice(format.prefix.length), 'hex')
  const given = await derive(password, stored.salt, format.iterations, format.keyLength, 'sha256')
  return given.length === expected.length && timingSafeEqual(given, expected)
}
