import type { AdminViewServerProps } from 'payload'

import { isDriveBackupRunning } from '@/features/backup/run-drive-backup'
import { loadGoogleSettings } from '@/features/google-account/google-client'

import { can } from '../../access/permissions'
import { startDriveBackup } from '../actions/backups'
import { loadBackupStatus } from '../backup-status'
import { BackupStatusCard } from '../components/BackupStatusCard'
import { formatDateTime } from '../labels'
import { Intro } from '../ui/Intro'
import { AdminPage, Denied } from './AdminPage'

const DRIVE_NOTICE: Record<string, string> = {
  started: 'النسخة بتترفع دلوقتي على Drive. حدّث الصفحة بعد دقايق تشوف النتيجة.',
  cancelled: 'الربط مع جوجل اتلغى، ومفيش حاجة اترفعت.',
  expired: 'الطلب خلص وقته أو صلاحية Drive ما اتدّتش. ابدأ تاني.',
  denied: 'الحساب ده ملوش صلاحية النسخ الاحتياطي.',
  failed: 'جوجل رفض الطلب. جرّب تاني، ولو اتكررت راجع بيانات جوجل في التكاملات.',
  invalid: 'كلمة سر النسخة لازم تكون 12 حرف على الأقل، ومتطابقة في الخانتين.',
  busy: 'فيه نسخة شغالة دلوقتي. استنى لما تخلص.',
  setup: 'حط Client ID و Client Secret بتوع جوجل في التكاملات الأول.',
}

const STATUS_LABEL = { running: 'شغالة', succeeded: 'نجحت', failed: 'فشلت' } as const
const KIND_LABEL = { daily: 'يومية', manual: 'يدوي' } as const

function megabytes(bytes: number | null | undefined): string {
  return typeof bytes === 'number' ? `${(bytes / 1_048_576).toFixed(1)} MB` : ''
}

export async function BackupsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'backups')) {
    return <Denied {...props} title="النسخ الاحتياطي" />
  }

  const [status, google, runs] = await Promise.all([
    loadBackupStatus(req),
    loadGoogleSettings(),
    req.payload.find({ collection: 'backup-runs', sort: '-startedAt', limit: 15, depth: 0, req }),
  ])
  const notice = DRIVE_NOTICE[String(props.searchParams?.drive ?? '')]
  const busy = isDriveBackupRunning()

  return (
    <AdminPage {...props}>
      <Intro title="النسخ الاحتياطي" help="يأخذ الخادم نسخة مشفرة كل ليلة، ويمكنك من هنا حفظ نسخة إضافية على أي حساب Google Drive في أي وقت." />
      {notice && (
        <p className="gz-notice" role="status">
          {notice}
        </p>
      )}
      <BackupStatusCard status={status} href="#history" />

      <section className="gz-card">
        <h2>نسخة دلوقتي على Google Drive</h2>
        {google ? (
          <form action={startDriveBackup} className="gz-form">
            <label>
              كلمة سر النسخة
              <input type="password" name="passphrase" required minLength={12} maxLength={200} autoComplete="new-password" />
            </label>
            <label>
              اكتبها تاني
              <input type="password" name="confirm" required minLength={12} maxLength={200} autoComplete="new-password" />
            </label>
            <label>
              إيميل جوجل (اختياري)
              <input type="email" name="email" maxLength={200} className="gz-ltr" placeholder="name@gmail.com" />
            </label>
            <button className="gz-button" type="submit" disabled={busy}>
              {busy ? 'فيه نسخة شغالة' : 'اختار حساب جوجل وابدأ'}
            </button>
          </form>
        ) : (
          <p className="gz-notice">محتاج تحط Client ID و Client Secret بتوع جوجل في «التكاملات» الأول.</p>
        )}
        <p className="gz-muted">
          النسخة بتتشفر بكلمة السر دي قبل ما تخرج من السيرفر، ومش بنحفظها في أي مكان. من غيرها النسخة ملهاش لازمة، فاحفظها في مكان أمين. إذن جوجل
          بيتلغى أول ما الرفع يخلص.
        </p>
      </section>

      <section className="gz-card" id="history">
        <h2>آخر النسخ</h2>
        <ul className="gz-list">
          {runs.docs.map((run) => (
            <li key={run.id} className="gz-row">
              <span>
                <strong>{KIND_LABEL[run.kind]}</strong>
                <span className="gz-muted"> · {formatDateTime(run.startedAt)}</span>
                {run.destination && <span className="gz-muted"> · {run.destination}</span>}
              </span>
              <span>
                <span className="gz-muted gz-ltr">{megabytes(run.sizeBytes)} </span>
                <span className="gz-pill" data-tone={run.status === 'succeeded' ? 'ok' : run.status === 'failed' ? 'danger' : undefined}>
                  {STATUS_LABEL[run.status]}
                </span>
              </span>
            </li>
          ))}
          {runs.docs.length === 0 && <li className="gz-muted">لسه مفيش نسخ متسجلة.</li>}
        </ul>
      </section>

      <section className="gz-card" id="restore">
        <h2>الاسترجاع</h2>
        <p className="gz-muted">
          الاسترجاع بيوقف الموقع دقايق وبيرجّع كل البيانات لوقت النسخة، فمش بيتعمل بزرار من هنا. ابعت للمسؤول التقني اسم النسخة من الجدول اللي فوق
          وكلمة السر بتاعتها، وهو بيفكها ويرجّعها على السيرفر.
        </p>
      </section>
    </AdminPage>
  )
}
