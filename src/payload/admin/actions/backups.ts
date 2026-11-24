'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { deriveBackupKey } from '@/features/backup/backup-cipher'
import { holdBackupKey } from '@/features/backup/pending-backups'
import { isDriveBackupRunning } from '@/features/backup/run-drive-backup'
import { loadGoogleSettings } from '@/features/google-account/google-client'
import { getEnv } from '@/lib/env'
import { buildAuthUrl, createPkcePair, GOOGLE_SCOPES } from '@/lib/google/oauth'
import { newStateValue, OAUTH_STATE_COOKIE, OAUTH_STATE_MAX_AGE_SECONDS, sealState } from '@/lib/google/oauth-state'
import { stateCookieOptions } from '@/lib/google/state-cookie'

import { requirePermission } from '../session'

const input = z
  .object({
    passphrase: z.string().min(12).max(200),
    confirm: z.string().max(200),
    email: z.string().email().max(200).or(z.literal('')),
  })
  .strict()
  .refine((form) => form.passphrase === form.confirm)

export async function startDriveBackup(formData: FormData): Promise<void> {
  const { user } = await requirePermission('backups')
  const form = input.safeParse({ passphrase: formData.get('passphrase'), confirm: formData.get('confirm'), email: formData.get('email') ?? '' })
  if (!form.success || !user) redirect('/admin/backups?drive=invalid')
  if (isDriveBackupRunning()) redirect('/admin/backups?drive=busy')

  const settings = await loadGoogleSettings()
  if (!settings) redirect('/admin/backups?drive=setup')

  const backupId = holdBackupKey(user.id, deriveBackupKey(form.data.passphrase))
  const { verifier, challenge } = createPkcePair()
  const state = newStateValue()
  const sealed = sealState({ purpose: 'driveBackup', state, verifier, backupId, issuedAt: Date.now() }, getEnv().PAYLOAD_SECRET)

  const jar = await cookies()
  jar.set(OAUTH_STATE_COOKIE, sealed, stateCookieOptions(OAUTH_STATE_MAX_AGE_SECONDS))
  redirect(buildAuthUrl(settings.client, { scopes: GOOGLE_SCOPES.driveBackup, state, challenge, loginHint: form.data.email || undefined }))
}
