import type { AdminViewServerProps } from 'payload'

import type { ImageBuild } from '@/lib/github/image-builds'
import type { Deployment } from '@/payload-types'

import { isOwnerUser } from '../../access/permissions'
import { requestDeployment, saveGithubToken } from '../actions/updates'
import { AutoRefresh } from '../components/AutoRefresh'
import { ConfirmButton } from '../components/ConfirmButton'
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

const short = (sha: string | null | undefined) => (sha ? sha.slice(0, 7) : '—')

function summary(state: SiteUpdateState): { label: string; tone: Tone } {
  if (state.open) return { label: 'التحديث شغال', tone: 'warn' }
  if (state.githubProblem) return { label: 'مش قادرين نشوف النسخ', tone: 'warn' }
  if (state.newest) return { label: 'فيه نسخة جديدة جاهزة', tone: 'gold' }
  if (state.building) return { label: 'نسخة جديدة بتتبني على GitHub', tone: 'info' }
  if (state.failed) return { label: 'آخر بناء على GitHub فشل', tone: 'danger' }
  return { label: 'الموقع بأحدث نسخة', tone: 'ok' }
}

function VersionLine({ build, sha }: { build: ImageBuild | null; sha: string | null }) {
  return (
    <span className="gz-grow">
      <b>{build?.title || (sha ? 'نسخة' : 'نسخة مش معروفة')}</b>
      <small className="gz-ltr">
        {short(build?.sha ?? sha)}
        {build && ` · ${formatDateTime(build.at)}`}
      </small>
    </span>
  )
}

function DeployButton({ kind, build, disabled, children }: { kind: Deployment['kind']; build: ImageBuild; disabled: boolean; children: string }) {
  return (
    <form action={requestDeployment}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="tag" value={build.sha} />
      <ConfirmButton className={kind === 'update' ? 'gz-btn gz-btn--book' : 'gz-btn gz-btn--ghost'} confirmLabel="اضغط تاني للتأكيد" disabled={disabled}>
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

  return (
    <AdminPage {...props}>
      {state.open && <AutoRefresh />}
      <Intro title="تحديث الموقع" help="لما نعدّل في الكود، GitHub بيبني نسخة جديدة. من هنا تختار إمتى السيرفر ينقل لها، أو يرجع للنسخة اللي قبلها." />
      {notice && (
        <p className="gz-notice" role="status">
          {notice}
        </p>
      )}

      <div className="gz-grid">
        <Card title="الحالة" span={7} action={<Pill tone={status.tone}>{status.label}</Pill>}>
          <div className="gz-list">
            <div className="gz-list-row">
              <VersionLine build={state.current.build} sha={state.current.sha} />
              <Pill tone="ok">الشغالة دلوقتي</Pill>
            </div>
            {state.newest && (
              <div className="gz-list-row">
                <VersionLine build={state.newest} sha={state.newest.sha} />
                <DeployButton kind="update" build={state.newest} disabled={locked}>
                  حدّث الموقع الآن
                </DeployButton>
              </div>
            )}
            {state.previous && (
              <div className="gz-list-row">
                <VersionLine build={state.previous} sha={state.previous.sha} />
                <DeployButton kind="rollback" build={state.previous} disabled={locked}>
                  ارجع للنسخة دي
                </DeployButton>
              </div>
            )}
          </div>
          {state.open && (
            <p className="gz-muted">
              {KIND[state.open.kind]} لنسخة <span className="gz-ltr">{short(state.open.tag)}</span>: {STATUS[state.open.status].label}. الموقع ممكن يقف
              ثواني وهو بيقوم بالنسخة الجديدة.
            </p>
          )}
          {state.previous && (
            <p className="gz-muted">الرجوع بيرجّع الكود بس. لو النسخة الجديدة غيّرت في شكل البيانات، خد نسخة احتياطية الأول.</p>
          )}
          {state.githubProblem && <p className="gz-notice">{GITHUB_PROBLEM[state.githubProblem]}</p>}
        </Card>

        <Card title="السيرفر" span={5} help="سكربت صغير على السيرفر بيسأل اللوحة كل دقيقة لو فيه تحديث مطلوب، وهو اللي بيسحب النسخة ويشغلها.">
          <div className="gz-list">
            <div className="gz-list-row">
              <span className="gz-grow">
                <b>التحديث من اللوحة</b>
                <small>{state.agentReady ? 'متفعّل في إعدادات السيرفر' : 'محتاج DEPLOY_AGENT_SECRET في .env'}</small>
              </span>
              <Pill tone={state.agentReady ? 'ok' : 'warn'}>{state.agentReady ? 'جاهز' : 'مش متجهز'}</Pill>
            </div>
            <div className="gz-list-row">
              <span className="gz-grow">
                <b>آخر تواصل من السيرفر</b>
                <small>{state.agentSeenAt ? formatDateTime(state.agentSeenAt.toISOString()) : 'لسه ما سألش من ساعة ما الموقع اشتغل'}</small>
              </span>
            </div>
          </div>
          <form action={saveGithubToken} className="gz-form">
            <label>
              توكن GitHub {state.githubProblem ? '' : '(متحفوظ، اكتب جديد لو عاوز تغيّره)'}
              <input name="token" type="password" required maxLength={260} autoComplete="off" className="gz-ltr" placeholder="github_pat_…" />
            </label>
            <button className="gz-btn gz-btn--ghost" type="submit">
              احفظ
            </button>
          </form>
        </Card>

        <Card title="آخر التحديثات" span={12}>
          {state.history.length === 0 ? (
            <Empty title="لسه مفيش تحديثات من اللوحة" />
          ) : (
            <div className="gz-list">
              {state.history.map((run) => (
                <div key={run.id} className="gz-list-row">
                  <span className="gz-grow">
                    <b>
                      {KIND[run.kind]} · {run.title || short(run.tag)}
                    </b>
                    <small>
                      {formatDateTime(run.createdAt)}
                      {typeof run.requestedBy === 'object' && run.requestedBy && ` · ${run.requestedBy.name}`}
                      <span className="gz-ltr"> · {short(run.fromTag)} → {short(run.tag)}</span>
                      {run.error && ` · ${run.error}`}
                    </small>
                  </span>
                  <Pill tone={STATUS[run.status].tone}>{STATUS[run.status].label}</Pill>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AdminPage>
  )
}
