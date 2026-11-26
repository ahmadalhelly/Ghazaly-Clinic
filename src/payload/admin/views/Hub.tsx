import type { AdminViewServerProps, CollectionSlug, PayloadRequest } from 'payload'

import { Icon } from '../shell/Icon'
import { HUB_TITLES, HUBS, pathOf, type HubChild, type HubName } from '../shell/nav-entries'
import { canOpen } from '../shell/nav-model'
import { Intro } from '../ui/Intro'
import { AdminPage } from './AdminPage'

async function countOf(child: HubChild, req: PayloadRequest): Promise<number | null> {
  if (!('collection' in child)) return null
  const { totalDocs } = await req.payload.count({ collection: child.collection as CollectionSlug, overrideAccess: false, user: req.user, req })
  return totalDocs
}

async function Hub({ name, props }: { name: HubName; props: AdminViewServerProps }) {
  const { req, permissions } = props.initPageResult
  const access = { adminRoute: req.payload.config.routes.admin, permissions, user: req.user }
  const children: HubChild[] = HUBS[name].filter((child) => canOpen(child, access))
  const counts = await Promise.all(children.map((child) => countOf(child, req)))
  const { title, lead } = HUB_TITLES[name]

  return (
    <AdminPage {...props}>
      <Intro title={title} lead={lead} />
      {children.length === 0 ? (
        <p className="gz-notice">الصفحة دي محتاجة صلاحيات مش عندك.</p>
      ) : (
        <div className="gz-hub">
          {children.map((child, index) => (
            <a key={child.label} className="gz-glass gz-hub__card" href={pathOf(child, access.adminRoute)}>
              <span className="gz-hub__icon">
                <Icon name={child.icon} />
              </span>
              <span className="gz-hub__text">
                <b>{child.label}</b>
                <small>{child.hint}</small>
              </span>
              {counts[index] !== null && <span className="gz-hub__count gz-num">{counts[index]}</span>}
            </a>
          ))}
        </div>
      )}
    </AdminPage>
  )
}

export const ContentHub = (props: AdminViewServerProps) => <Hub name="content" props={props} />
export const TeamHub = (props: AdminViewServerProps) => <Hub name="team" props={props} />
export const SettingsHub = (props: AdminViewServerProps) => <Hub name="settings" props={props} />
