#!/usr/bin/env node
// Decrypts a backup downloaded from Google Drive (made by "Backup to Drive" in the dashboard).
//   BACKUP_PASSPHRASE='...' node scripts/decrypt-backup.mjs ghazaly-db-20261125-0930.dump.enc > db.dump
import { createDecipheriv, scryptSync } from 'node:crypto'
import { createReadStream, openSync, readSync, statSync, closeSync } from 'node:fs'
import { pipeline } from 'node:stream/promises'

const MAGIC = 'GZBK1'
const HEADER = MAGIC.length + 16 + 12
const TAG = 16

const [file] = process.argv.slice(2)
const passphrase = process.env.BACKUP_PASSPHRASE
if (!file || !passphrase) {
  process.stderr.write('usage: BACKUP_PASSPHRASE=... node scripts/decrypt-backup.mjs <file.enc> > <output>\n')
  process.exit(2)
}

const size = statSync(file).size
const fd = openSync(file, 'r')
const header = Buffer.alloc(HEADER)
const tag = Buffer.alloc(TAG)
readSync(fd, header, 0, HEADER, 0)
readSync(fd, tag, 0, TAG, size - TAG)
closeSync(fd)

if (header.subarray(0, MAGIC.length).toString() !== MAGIC) {
  process.stderr.write('not a Ghazaly backup file\n')
  process.exit(1)
}

const salt = header.subarray(MAGIC.length, MAGIC.length + 16)
const iv = header.subarray(MAGIC.length + 16, HEADER)
const key = scryptSync(passphrase.normalize('NFKC'), salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
const decipher = createDecipheriv('aes-256-gcm', key, iv).setAuthTag(tag)

try {
  await pipeline(createReadStream(file, { start: HEADER, end: size - TAG - 1 }), decipher, process.stdout)
} catch {
  process.stderr.write('wrong passphrase or damaged file\n')
  process.exit(1)
}
