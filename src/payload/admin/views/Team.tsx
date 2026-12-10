import type { AdminViewServerProps } from 'payload'

import { PERMISSION_LABELS, PERMISSIONS } from '@/domain/permission'
import type { Role } from '@/payload-types'

import { can, canGrant } from '../../access/permissions'
import { restoreGlobalVersion } from '../actions/globals'
import { InvitesCard } from '../components/InvitesCard'
import { loadInvites } from '../data/invites'
import { loadRecentVersions } from '../data/versions'
import { formatDateTime } from '../labels'
import { Icon } from '../shell/Icon'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Avatar, Empty, Pill } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

function scopeOf(role: Role | null, owner: boolean): string {
  if (owner) return 'كل الصلاحيات، وتحديث الموقع، وإدارة الملاك'
  const granted = (role?.permissions ?? []).filter((permission) => PERMISSIONS.includes(permission))
  if (granted.length === 0) return 'مفيش صلاحيات لسه'
  return granted.map((permission) => PERMISSION_LABELS[permission]).join('، ')
}

const SECURITY = [
  { label: 'قفل الحساب بعد 5 محاولات دخول خاطئة', sub: 'لمدة 15 دقيقة' },
  { label: 'تسجيل خروج تلقائي بعد 8 ساعات', sub: 'يتطلب تسجيل الدخول من جديد' },
  { label: 'الكوكيز Strict و Secure', sub: 'لا يمكن استخدام الجلسة من موقع آخر' },
  { label: 'المفاتيح متشفرة على السيرفر', sub: 'لا تُعرض لأي مستخدم بعد حفظها' },
  { label: 'تسجيل أي تصدير لبيانات المرضى', sub: 'اسم المستخدم ووقت التصدير' },
]

export async function TeamView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'team')) return <Denied {...props} title="الفريق والصلاحيات" />

  const admin = req.payload.config.routes.admin
  const [users, roles, versions, invites] = await Promise.all([
    req.payload.find({ collection: 'users', limit: 100, depth: 1, overrideAccess: false, user: req.user, req }),
    req.payload.find({ collection: 'roles', limit: 50, depth: 0, overrideAccess: false, user: req.user, req }),
    loadRecentVersions(req),
    loadInvites(req),
  ])
  const grantable = roles.docs.filter((role) => canGrant(req.user, role.permissions ?? []))

  return (
    <AdminPage {...props}>
      <Intro title="الفريق والصلاحيات" help="لكل دور صلاحيات محددة لا يرى خارجها. فريق التسويق مثلًا يطّلع على نتائج الحملات دون أرقام هواتف المرضى." />
      <Card
        title="المستخدمين"
        action={
          <a className="gz-btn gz-btn--book gz-btn--sm" href={`${admin}/collections/users/create`}>
            <Icon name="plus" />
            ضيف حد
          </a>
        }
      >
        <div className="gz-table-wrap">
          <table className="gz-table">
            <thead>
              <tr>
                <th>الاسم</th>
                <th>الدور</th>
                <th>يقدر يعمل</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.docs.map((member) => {
                const role = typeof member.role === 'object' ? member.role : null
                return (
                  <tr key={member.id}>
                    <td>
                      <div className="gz-who">
                        <Avatar name={member.name} />
                        <div>
                          <b>{member.name}</b>
                          <small className="gz-ltr">{member.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <Pill tone="gold">{member.isOwner ? 'المالك' : (role?.name ?? 'من غير دور')}</Pill>
                    </td>
                    <td>{scopeOf(role, Boolean(member.isOwner))}</td>
                    <td>
                      <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/users/${member.id}`}>
                        عدّل
                      </a>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <InvitesCard invites={invites} roles={grantable} notice={typeof props.searchParams?.invite === 'string' ? props.searchParams.invite : undefined} />
      <div className="gz-grid">
        <Card
          title="الأدوار"
          help="الأدوار المتاحة وعدد الصلاحيات في كل دور."
          span={7}
          action={
            <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/roles/create`}>
              <Icon name="plus" />
              دور جديد
            </a>
          }
        >
          {roles.docs.length === 0 ? (
            <Empty title="لسه مفيش أدوار" />
          ) : (
            <div className="gz-list">
              {roles.docs.map((role) => (
                <a key={role.id} className="gz-list-row" href={`${admin}/collections/roles/${role.id}`}>
                  <span className="gz-grow">
                    <b>{role.name}</b>
                    <small>{role.description || scopeOf(role, false)}</small>
                  </span>
                  <span className="gz-num gz-muted">{role.permissions?.length ?? 0} صلاحية</span>
                </a>
              ))}
            </div>
          )}
        </Card>
        <Card title="الأمان" help="إعدادات حماية مفعّلة على جميع الحسابات." span={5}>
          <div className="gz-list">
            {SECURITY.map((item) => (
              <div key={item.label} className="gz-list-row">
                <span className="gz-grow">
                  <b>{item.label}</b>
                  <small>{item.sub}</small>
                </span>
                <Pill tone="ok">شغال</Pill>
              </div>
            ))}
          </div>
        </Card>
        <Card title="سجل التعديلات" help="كل تعديل محفوظ بنسخته، ويمكن استرجاع أي نسخة سابقة." span={12}>
          {versions.length === 0 ? (
            <Empty title="لسه مفيش تعديلات محفوظة" />
          ) : (
            <div className="gz-list">
              {versions.map((version) => (
                <div key={`${version.slug}-${version.id}`} className="gz-list-row">
                  <span className="gz-grow">
                    <b>تعديل في {version.label}</b>
                    <small>{formatDateTime(version.at)}</small>
                  </span>
                  {version.current ? (
                    <Pill tone="ok">الحالية</Pill>
                  ) : (
                    <form action={restoreGlobalVersion}>
                      <input type="hidden" name="slug" value={version.slug} />
                      <input type="hidden" name="versionId" value={version.id} />
                      <button type="submit" className="gz-btn gz-btn--ghost gz-btn--sm">
                        رجّع
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AdminPage>
  )
}
