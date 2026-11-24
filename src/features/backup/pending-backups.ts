import { randomUUID } from 'node:crypto'

import type { BackupKey } from './backup-cipher'

type PendingBackup = { userId: number; key: BackupKey; expiresAt: number }

const TTL_MS = 10 * 60 * 1000
const pending = new Map<string, PendingBackup>()

// Holds the derived key while the owner is on Google's consent screen. Memory only, one use,
// gone after ten minutes; the passphrase itself is never kept.
export function holdBackupKey(userId: number, key: BackupKey, now = Date.now()): string {
  for (const [id, entry] of pending) if (entry.expiresAt <= now) pending.delete(id)
  const id = randomUUID()
  pending.set(id, { userId, key, expiresAt: now + TTL_MS })
  return id
}

export function takeBackupKey(id: string, now = Date.now()): PendingBackup | null {
  const entry = pending.get(id)
  pending.delete(id)
  return entry && entry.expiresAt > now ? entry : null
}
