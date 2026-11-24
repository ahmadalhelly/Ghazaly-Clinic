import { DefaultTemplate } from '@payloadcms/next/templates'
import type { AdminViewServerProps } from 'payload'
import type { ReactNode } from 'react'

type BodyProps = {
  title?: string
  lead?: ReactNode
  actions?: ReactNode
  children: ReactNode
}

// The dashboard route already sits inside Payload's template; custom routes get it from AdminPage.
export function PageBody({ title, lead, actions, children }: BodyProps) {
  return (
    <div className="gutter--left gutter--right gz-page">
      {title && (
        <header className="gz-head">
          <div>
            <h1>{title}</h1>
            {lead && <p className="gz-muted">{lead}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </div>
  )
}

export function AdminPage({
  initPageResult,
  params,
  searchParams,
  title,
  lead,
  actions,
  children,
}: AdminViewServerProps & BodyProps & { title: string }) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      searchParams={searchParams}
      user={req.user ?? undefined}
      viewActions={req.payload.config.admin.components?.actions}
      visibleEntities={visibleEntities}
    >
      <PageBody title={title} lead={lead} actions={actions}>
        {children}
      </PageBody>
    </DefaultTemplate>
  )
}

export function NotionUnavailable() {
  return <p className="gz-notice">نوشن مش بيرد دلوقتي. البيانات دي بتيجي منه مباشرة، جرّب كمان دقيقة.</p>
}
