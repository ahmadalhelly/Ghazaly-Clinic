import { DefaultTemplate } from '@payloadcms/next/templates'
import type { AdminViewServerProps } from 'payload'
import type { ReactNode } from 'react'

import { HubTabs } from '../shell/HubTabs'
import { buildNav } from '../shell/nav-model'
import { Intro } from '../ui/Intro'

export function PageBody({ children }: { children: ReactNode }) {
  return <div className="gutter--left gutter--right gz-page">{children}</div>
}

// The dashboard route already sits inside Payload's template; every other custom route gets it from here.
export function AdminPage({ initPageResult, params, searchParams, children }: AdminViewServerProps & { children: ReactNode }) {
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
      <PageBody>
        {req.user && <HubTabs links={buildNav({ adminRoute: req.payload.config.routes.admin, permissions, user: req.user })} />}
        {children}
      </PageBody>
    </DefaultTemplate>
  )
}

export function Denied({ title, ...props }: AdminViewServerProps & { title: string }) {
  return (
    <AdminPage {...props}>
      <Intro title={title} lead="هذه الصفحة تتطلب صلاحية غير متاحة لحسابك. تواصل مع مالك الحساب إذا احتجت إليها." />
    </AdminPage>
  )
}
