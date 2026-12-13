import type { AdminViewServerProps } from 'payload'

import type { ImageBuild } from '@/lib/github/image-builds'
import type { Deployment } from '@/payload-types'

import { isOwnerUser } from '../../access/permissions'
import { requestDeployment, saveGithubToken } from '../actions/updates'
import { AutoRefresh } from '../components/AutoRefresh'
import { ConfirmButton } from '../components/ConfirmButton'
import { RefreshButton } from '../components/RefreshButton'
import { loadSiteUpdate, type SiteUpdateState } from '../data/site-update'
import { formatDateTime } from '../labels'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Empty, Pill, type Tone } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

const NOTICE: Record<string, string> = {
  queued: 'الطلب وصل. السيرفر هيبدأ خلال دقيقة، والصفحة هتتحدث لوحدها.',
  busy: 'فيه تحديث شغال دلوقتي. استنى لما يخلص.',
  current: 'النسخة دي هي اللي شغالة دلوقتي.',
  unknown: 'النسخة دي مش جاهزة على GitHub. حدّث الصفحة وجرّب تاني.',
  agent: 'السيرفر لسه مش متجهز للتحديث من اللوحة. شوف الخطوات تحت.',
  invalid: 'الطلب ناقص. حدّث الصفحة وجرّب تاني.',
  token: 'التوكن لازم يبدأ بـ github_pat_. انسخه تاني من GitHub.',
  saved: 'التوكن اتحفظ متشفر.',
}

const GITHUB_PROBLEM = {
  missing: 'محتاج توكن GitHub عشان اللوحة تشوف النسخ الجاهزة.',
  rejected: 'GitHub رفض التوكن. اعمل توكن جديد بالخطوات تحت.',
  unreachable: 'GitHub مش بيرد دلوقتي. جرّب كمان دقيقة.',
} as const

const STATUS: Record<Deployment['status'], { label: string; tone: Tone }> = {
  pending: { label: 'مستني السيرفر', tone: 'info' },
  running: { label: 'شغال', tone: 'warn' },
  succeeded: { label: 'نجح', tone: 'ok' },
  failed: { label: 'فشل', tone: 'danger' },
}

const KIND: Record<Deployment['kind'], string> = { update: 'تحديث', rollback: 'رجوع' }

function summary(state: SiteUpdateState): { label: string; tone: Tone } {
  if (state.open) return { label: 'التحديث شغال', tone: 'warn' }
  if (state.githubProblem) return { label: 'مش قادرين نشوف النسخ', tone: 'warn' }
  if (state.newest) return { label: 'فيه نسخة جديدة جاهزة', tone: 'gold' }
  if (state.building) return { label: 'نسخة جديدة بتتبني على GitHub', tone: 'info' }
  if (state.failed) return { label: 'آخر بناء على GitHub فشل', tone: 'danger' }
  return { label: 'الموقع بأحدث نسخة', tone: 'ok' }
}

function DeployButton({
  kind,
  build,
  disabled,
  children,
}: {
  kind: Deployment['kind']
  build: ImageBuild | null
  disabled: boolean
  children: string
}) {
  return (
    <form action={requestDeployment}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="tag" value={build?.sha ?? ''} />
      <ConfirmButton
        className={kind === 'update' ? 'gz-btn gz-btn--book' : 'gz-btn gz-btn--ghost'}
        confirmLabel="اضغط تاني للتأكيد"
        disabled={disabled || !build}
      >
        {children}
      </ConfirmButton>
    </form>
  )
}

export async function UpdatesView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!isOwnerUser(req.user)) return <Denied {...props} title="تحديث الموقع" />

  const state = await loadSiteUpdate(req.payload)
  const notice = NOTICE[String(props.searchParams?.notice ?? '')]
  const status = summary(state)
  const locked = Boolean(state.open) || !state.agentReady
  const buildUrl = new Map(state.builds.map((build) => [build.sha, build.url]))
  const installed = state.current.build?.notes ?? []

  return (
    <AdminPage {...props}>
      {state.open && <AutoRefresh />}
      <Intro
        title="تحديث الموقع"
        help="ينشر آخر نسخة جاهزة من GitHub على الموقع المباشر، ويرجع للإصدار السابق تلقائيًا لو النسخة الجديدة ما اشتغلتش."
      />
      {notice && (
        <p className="gz-notice" role="status">
          {notice}
        </p>
      )}

      <div className="gz-grid">
        <Card title="آخر نسخة جاهزة" action={<RefreshButton label="شوف النسخ الجديدة" pendingLabel="بيدور على GitHub…" />}>
          <p className="gz-update-status">
            <Pill tone={status.tone}>{status.label}</Pill>
          </p>
          {state.changes.length > 0 ? (
            <ul className="gz-changes">
              {state.changes.map((change) => (
                <li key={change}>{change}</li>
              ))}
            </ul>
          ) : (
            installed.length > 0 && (
              <>
                <p className="gz-muted">اللي نزل في آخر تحديث:</p>
                <ul className="gz-changes">
                  {installed.map((change) => (
                    <li key={change}>{change}</li>
                  ))}
                </ul>
              </>
            )
          )}
          <div className="gz-actions">
            <DeployButton kind="update" build={state.newest} disabled={locked}>
              حدّث الموقع الآن
            </DeployButton>
            <DeployButton kind="rollback" build={state.previous} disabled={locked}>
              ارجع للإصدار السابق
            </DeployButton>
          </div>
          {state.open && (
            <p className="gz-muted">
              {KIND[state.open.kind]}: {STATUS[state.open.status].label}. الموقع ممكن يقف ثواني وهو بيقوم بالنسخة الجديدة.
            </p>
          )}
          {state.previous && !state.open && (
            <p className="gz-muted">الرجوع بيرجّع الكود بس. لو النسخة الجديدة غيّرت في شكل البيانات، خد نسخة احتياطية الأول.</p>
          )}
          {!state.agentReady && <p className="gz-notice">السيرفر لسه مش متجهز للتحديث من اللوحة.</p>}
          {state.githubProblem && (
            <form action={saveGithubToken} className="gz-form">
              <p className="gz-notice">{GITHUB_PROBLEM[state.githubProblem]}</p>
              <label>
                توكن GitHub
                <input name="token" type="password" required maxLength={260} autoComplete="off" className="gz-ltr" placeholder="github_pat_…" />
              </label>
              <button className="gz-btn gz-btn--ghost" type="submit">
                احفظ
              </button>
            </form>
          )}
        </Card>

        <Card title="آخر العمليات">
          {state.history.length === 0 ? (
            <Empty title="لسه مفيش عمليات من اللوحة" />
          ) : (
            <div className="gz-list">
              {state.history.map((run) => {
                const url = buildUrl.get(run.tag)
                return (
                  <div key={run.id} className="gz-list-row">
                    <Pill tone={STATUS[run.status].tone}>{STATUS[run.status].label}</Pill>
                    <span className="gz-grow">
                      <b>{KIND[run.kind]}</b>
                      <small>
                        {formatDateTime(run.createdAt)}
                        {run.error && ` · ${run.error}`}
                      </small>
                    </span>
                    {url && (
                      <a className="gz-btn gz-btn--ghost gz-btn--sm" href={url} target="_blank" rel="noreferrer">
                        التفاصيل في GitHub
                      </a>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </div>
    </AdminPage>
  )
}
