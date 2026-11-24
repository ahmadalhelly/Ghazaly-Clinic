import type { PayloadRequest } from 'payload'

import { backupHealth, type BackupHealth } from '@/features/backup/backup-health'

import type { BackupRun } from '@/payload-types'

export type BackupStatus = { health: BackupHealth; lastRun: BackupRun | null; lastFailure: BackupRun | null }

export async function loadBackupStatus(req: PayloadRequest): Promise<BackupStatus> {
  const find = (where: Parameters<typeof req.payload.find>[0]['where']) =>
    req.payload.find({ collection: 'backup-runs', where, sort: '-startedAt', limit: 1, depth: 0, req }).then(({ docs }) => docs[0] ?? null)

  const [lastDaily, lastRun, lastFailure] = await Promise.all([
    find({ kind: { equals: 'daily' }, status: { equals: 'succeeded' } }),
    find({}),
    find({ status: { equals: 'failed' } }),
  ])
  return { health: backupHealth(lastDaily?.finishedAt ?? lastDaily?.startedAt ?? null), lastRun, lastFailure }
}
