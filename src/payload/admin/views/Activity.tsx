import type { AdminViewServerProps } from 'payload'

import type { AuditEntry, LoginEvent } from '@/payload-types'

import { can } from '../../access/permissions'
import { formatDateTime } from '../labels'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Empty, Pill, type Tone } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

const PAGE_SIZE = 40

const OPERATION: Record<AuditEntry['operation'], string> = { create: 'أضاف', update: 'عدّل', publish: 'نشر', delete: 'مسح' }

const OUTCOME: Record<LoginEvent['outcome'], { label: string; tone: Tone }> = {
  succeeded: { label: 'دخل', tone: 'ok' },
  secondStepPassed: { label: 'عدّى الخطوة التانية', tone: 'ok' },
  twoFactorEnabled: { label: 'فعّل التحقق بخطوتين', tone: 'info' },
  wrongPassword: { label: 'كلمة سر غلط', tone: 'warn' },
  wrongCode: { label: 'كود غلط', tone: 'warn' },
  unknownEmail: { label: 'إيميل مش مسجل', tone: 'danger' },
  googleUnknown: { label: 'جوجل مش مسجل', tone: 'danger' },
  locked: { label: 'الحساب مقفول', tone: 'danger' },
}

const METHOD: Record<LoginEvent['method'], string> = { password: 'كلمة سر', google: 'جوجل', twoFactor: 'تطبيق المصادقة' }

const DEVICE: Record<NonNullable<LoginEvent['device']>, string> = { desktop: 'كمبيوتر', mobile: 'موبايل', tablet: 'تابلت', bot: 'برنامج آلي' }

const nameOf = (user: AuditEntry['user']) => (typeof user === 'object' && user ? user.name : 'حساب اتمسح')

function pageOf(value: unknown): number {
  const page = Number(value)
  return Number.isInteger(page) && page > 0 && page < 1000 ? page : 1
}

function Pager({ base, page, hasNext }: { base: string; page: number; hasNext: boolean }) {
  if (page === 1 && !hasNext) return null
  return (
    <div className="gz-form">
      {page > 1 && (
        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${base}&page=${page - 1}`}>
          الأحدث
        </a>
      )}
      {hasNext && (
        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${base}&page=${page + 1}`}>
          الأقدم
        </a>
      )}
    </div>
  )
}

export async function ActivityView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'team')) return <Denied {...props} title="سجل النشاط" />

  const admin = req.payload.config.routes.admin
  const tab = props.searchParams?.tab === 'logins' ? 'logins' : 'changes'
  const page = pageOf(props.searchParams?.page)
  const query = { sort: '-createdAt', limit: PAGE_SIZE, page, depth: 1, overrideAccess: false, user: req.user, req } as const

  const tabs = (
    <div className="gz-seg" role="group" aria-label="نوع السجل">
      <a href={`${admin}/activity?tab=changes`} aria-current={tab === 'changes' ? 'true' : undefined}>
        التعديلات
      </a>
      <a href={`${admin}/activity?tab=logins`} aria-current={tab === 'logins' ? 'true' : undefined}>
        الدخول
      </a>
    </div>
  )

  if (tab === 'logins') {
    const events = await req.payload.find({ collection: 'login-events', ...query })
    return (
      <AdminPage {...props}>
        <Intro title="سجل النشاط" help="كل محاولة دخول للوحة، ناجحة أو لا، بالجهاز والمتصفح وعنوان الـ IP. بيتمسح لوحده بعد 6 شهور." />
        <Card title="محاولات الدخول" action={tabs}>
          {events.docs.length === 0 ? (
            <Empty title="لسه مفيش محاولات دخول متسجلة" />
          ) : (
            <div className="gz-list">
              {events.docs.map((event) => (
                <div key={event.id} className="gz-list-row">
                  <span className="gz-grow">
                    <b className="gz-ltr">{event.email || '—'}</b>
                    <small>
                      {formatDateTime(event.createdAt)} · {METHOD[event.method]}
                      {event.device && ` · ${DEVICE[event.device]}`} · <bdi>{event.browser}</bdi> · <bdi>{event.os}</bdi> · <bdi>{event.ip}</bdi>
                    </small>
                  </span>
                  <Pill tone={OUTCOME[event.outcome].tone}>{OUTCOME[event.outcome].label}</Pill>
                </div>
              ))}
            </div>
          )}
          <Pager base={`${admin}/activity?tab=logins`} page={page} hasNext={events.hasNextPage} />
        </Card>
      </AdminPage>
    )
  }

  const entries = await req.payload.find({ collection: 'audit-entries', ...query })
  return (
    <AdminPage {...props}>
      <Intro
        title="سجل النشاط"
        help="مين أضاف أو عدّل أو نشر أو مسح إيه، وإمتى، والخانات اللي اتغيرت. القيم نفسها مش بتتسجل. بيتمسح لوحده بعد سنة."
      />
      <Card title="التعديلات" action={tabs}>
        {entries.docs.length === 0 ? (
          <Empty title="لسه مفيش تعديلات متسجلة" />
        ) : (
          <div className="gz-list">
            {entries.docs.map((entry) => {
              const fields = Array.isArray(entry.fields) ? entry.fields.length : 0
              return (
                <div key={entry.id} className="gz-list-row">
                  <span className="gz-grow">
                    <b>
                      {nameOf(entry.user)} {OPERATION[entry.operation]} في {entry.targetLabel || entry.target}
                      {entry.docTitle && ` · ${entry.docTitle}`}
                    </b>
                    <small>
                      {formatDateTime(entry.createdAt)}
                      {entry.operation === 'update' && fields > 0 && ` · ${fields} خانة اتغيرت`}
                    </small>
                  </span>
                </div>
              )
            })}
          </div>
        )}
        <Pager base={`${admin}/activity?tab=changes`} page={page} hasNext={entries.hasNextPage} />
      </Card>
    </AdminPage>
  )
}
