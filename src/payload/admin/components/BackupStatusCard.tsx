import type { BackupStatus } from '../backup-status'
import { formatDateTime } from '../labels'

const HEADLINE = {
  ok: 'النسخ الاحتياطي اليومي شغال',
  late: 'فات أكتر من يوم من غير نسخة احتياطية',
  never: 'لسه مفيش نسخة احتياطية يومية اتسجلت',
} as const

export function BackupStatusCard({ status, href }: { status: BackupStatus; href: string }) {
  const { health, lastRun, lastFailure } = status
  const failedLast = lastRun?.status === 'failed'
  const tone = health.state === 'ok' && !failedLast ? 'ok' : 'warn'

  return (
    <a className="gz-card gz-backup" href={href} data-tone={tone}>
      <h2>{failedLast ? 'آخر نسخة احتياطية فشلت' : HEADLINE[health.state]}</h2>
      {health.lastSuccessAt && <p className="gz-muted">آخر نسخة يومية ناجحة: {formatDateTime(health.lastSuccessAt)}</p>}
      {failedLast && lastFailure?.error && <p className="gz-muted">{lastFailure.error}</p>}
    </a>
  )
}
