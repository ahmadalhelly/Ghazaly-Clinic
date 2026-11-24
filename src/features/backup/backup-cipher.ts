import { createCipheriv, randomBytes, scryptSync } from 'node:crypto'
import { Transform } from 'node:stream'

// File layout, read back by scripts/decrypt-backup.mjs:
// "GZBK1" | salt (16) | iv (12) | AES-256-GCM ciphertext | auth tag (16)
export const BACKUP_MAGIC = Buffer.from('GZBK1')
export const SCRYPT = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const

export type BackupKey = { key: Buffer; salt: Buffer }

export function deriveBackupKey(passphrase: string, salt = randomBytes(16)): BackupKey {
  return { key: scryptSync(passphrase.normalize('NFKC'), salt, 32, SCRYPT), salt }
}

export function createEncryptStream({ key, salt }: BackupKey): Transform {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  let headerSent = false

  return new Transform({
    transform(chunk: Buffer, _encoding, done) {
      if (!headerSent) {
        this.push(Buffer.concat([BACKUP_MAGIC, salt, iv]))
        headerSent = true
      }
      done(null, cipher.update(chunk))
    },
    flush(done) {
      if (!headerSent) this.push(Buffer.concat([BACKUP_MAGIC, salt, iv]))
      this.push(cipher.final())
      done(null, cipher.getAuthTag())
    },
  })
}
