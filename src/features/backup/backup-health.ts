export type BackupHealth = { state: 'ok' | 'late' | 'never'; lastSuccessAt: string | null }

// The nightly run is at 02:15; two extra hours of slack before warning.
export const DAILY_BACKUP_GRACE_HOURS = 26

export function backupHealth(lastDailySuccessAt: string | null, now = new Date()): BackupHealth {
  if (!lastDailySuccessAt) return { state: 'never', lastSuccessAt: null }
  const ageHours = (now.getTime() - new Date(lastDailySuccessAt).getTime()) / 3_600_000
  return { state: ageHours <= DAILY_BACKUP_GRACE_HOURS ? 'ok' : 'late', lastSuccessAt: lastDailySuccessAt }
}
