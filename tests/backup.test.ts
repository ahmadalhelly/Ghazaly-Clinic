import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { buffer } from 'node:stream/consumers'

import { describe, expect, it } from 'vitest'

import { createEncryptStream, deriveBackupKey } from '@/features/backup/backup-cipher'
import { backupHealth } from '@/features/backup/backup-health'
import { holdBackupKey, takeBackupKey } from '@/features/backup/pending-backups'
import { childProcessEnv } from '@/lib/env'

const SCRIPT = join(import.meta.dirname, '..', 'scripts', 'decrypt-backup.mjs')

async function encryptToFile(plain: Buffer, passphrase: string): Promise<string> {
  const file = join(mkdtempSync(join(tmpdir(), 'gz-backup-')), 'db.dump.enc')
  writeFileSync(file, await buffer(Readable.from([plain]).pipe(createEncryptStream(deriveBackupKey(passphrase)))))
  return file
}

describe('backup encryption', () => {
  it('is reversed by the restore script with the right passphrase only', async () => {
    const plain = Buffer.from('PGDMP fake dump '.repeat(5000))
    const file = await encryptToFile(plain, 'correct horse battery')
    const decrypted = execFileSync('node', [SCRIPT, file], { env: childProcessEnv({ BACKUP_PASSPHRASE: 'correct horse battery' }) })
    expect(decrypted.equals(plain)).toBe(true)
    expect(() => execFileSync('node', [SCRIPT, file], { env: childProcessEnv({ BACKUP_PASSPHRASE: 'wrong passphrase!!' }), stdio: 'pipe' })).toThrow()
  })
})

describe('backupHealth', () => {
  const now = new Date('2026-11-25T10:00:00Z')
  it('warns once a day passes without a nightly backup', () => {
    expect(backupHealth('2026-11-25T00:20:00Z', now).state).toBe('ok')
    expect(backupHealth('2026-11-24T00:20:00Z', now).state).toBe('late')
    expect(backupHealth(null, now).state).toBe('never')
  })
})

describe('pending backup keys', () => {
  it('can be taken once and expire after ten minutes', () => {
    const key = deriveBackupKey('a long passphrase')
    const first = holdBackupKey(1, key, 0)
    expect(takeBackupKey(first, 1_000)?.userId).toBe(1)
    expect(takeBackupKey(first, 1_000)).toBeNull()
    const second = holdBackupKey(1, key, 0)
    expect(takeBackupKey(second, 11 * 60_000)).toBeNull()
  })
})
