import { pipeline } from 'node:stream/promises'
import { PassThrough } from 'node:stream'

import type { Payload } from 'payload'

import { getEnv } from '@/lib/env'
import { createFolder, uploadStream } from '@/lib/google/drive'
import { revokeToken } from '@/lib/google/oauth'
import { logger } from '@/lib/logger'

import { createEncryptStream, type BackupKey } from './backup-cipher'
import { databaseDump, mediaArchive, type BackupSource } from './backup-sources'

type DriveBackup = { payload: Payload; accessToken: string; email: string; key: BackupKey; userId: number }

let running = false

export function isDriveBackupRunning(): boolean {
  return running
}

const stamp = (date: Date) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo', dateStyle: 'short', timeStyle: 'short' }).format(date).replace(/[: ]/g, '-')

async function uploadEncrypted(accessToken: string, folderId: string, name: string, source: BackupSource, key: BackupKey): Promise<number> {
  const encrypted = new PassThrough()
  const upload = uploadStream(accessToken, { name, parentId: folderId, body: encrypted }).catch((error: unknown) => {
    encrypted.destroy(error instanceof Error ? error : new Error(String(error)))
    throw error
  })
  const [size] = await Promise.all([
    upload,
    pipeline(source.stream, createEncryptStream(key), encrypted),
    source.finished,
  ])
  return size
}

// Runs after the OAuth callback has already redirected the owner, so it reports through the backup-runs row.
export async function runDriveBackup({ payload, accessToken, email, key, userId }: DriveBackup): Promise<void> {
  const started = new Date()
  const run = await payload.create({
    collection: 'backup-runs',
    data: { kind: 'manual', status: 'running', startedAt: started.toISOString(), destination: `Google Drive · ${email}`, requestedBy: userId },
    overrideAccess: true,
  })

  running = true
  try {
    const name = `ghazaly-${stamp(started)}`
    const folderId = await createFolder(accessToken, `Ghazaly backup ${stamp(started)}`)
    const mediaDir = payload.collections.media.config.upload.staticDir ?? 'media'
    const dbBytes = await uploadEncrypted(accessToken, folderId, `${name}-db.dump.enc`, databaseDump(getEnv().DATABASE_URL), key)
    const mediaBytes = await uploadEncrypted(accessToken, folderId, `${name}-media.tar.gz.enc`, mediaArchive(mediaDir), key)

    await payload.update({
      collection: 'backup-runs',
      id: run.id,
      data: { status: 'succeeded', finishedAt: new Date().toISOString(), sizeBytes: dbBytes + mediaBytes },
      overrideAccess: true,
    })
  } catch (error) {
    logger.error('drive backup failed', { runId: run.id, error: String(error) })
    await payload.update({
      collection: 'backup-runs',
      id: run.id,
      data: { status: 'failed', finishedAt: new Date().toISOString(), error: String(error).slice(0, 300) },
      overrideAccess: true,
    })
  } finally {
    running = false
    key.key.fill(0)
    await revokeToken(accessToken)
  }
}
