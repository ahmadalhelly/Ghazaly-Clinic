import type { AdminViewServerProps } from 'payload'

import { PERMISSION_LABELS, PERMISSIONS } from '@/domain/permission'
import type { Role } from '@/payload-types'

import { can } from '../../access/permissions'
import { restoreGlobalVersion } from '../actions/globals'
import { loadRecentVersions } from '../data/versions'
import { formatDateTime } from '../labels'
import { Icon } from '../shell/Icon'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Avatar, Empty, Pill } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

function scopeOf(role: Role | null, owner: boolean): string {
  if (owner) return 'كل حاجة، والتكاملات، والمستخدمين'
  const granted = (role?.permissions ?? []).filter((permission) => PERMISSIONS.includes(permission))
  if (granted.length === 0) return 'مفيش صلاحيات لسه'
  return granted.map((permission) => PERMISSION_LABELS[permission]).join('، ')
}

const SECURITY = [
  { label: 'قفل الحساب بعد 5 محاولات غلط', sub: 'لمدة ربع ساعة' },
  { label: 'خروج تلقائي بعد 8 ساعات', sub: 'لازم يدخل تاني' },
  { label: 'الكوكيز Strict و Secure', sub: 'محدش يقدر يستخدم الجلسة من موقع تاني' },
  { label: 'المفاتيح متشفرة على السيرفر', sub: 'ما بتظهرش لأي حد بعد الحفظ' },
  { label: 'تسجيل أي تصدير لبيانات المرضى', sub: 'مين صدّر وإمتى' },
]

export async function TeamView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'team')) return <Denied {...props} title="الفريق والصلاحيات" />

  const admin = req.payload.config.routes.admin
  const [users, roles, versions] = await Promise.all([
    req.payload.find({ collection: 'users', limit: 100, depth: 1, overrideAccess: false, user: req.user, req }),
    req.payload.find({ collection: 'roles', limit: 50, depth: 0, overrideAccess: false, user: req.user, req }),
    loadRecentVersions(req),
  ])

  return (
    <AdminPage {...props}>
      <Intro title="الفريق والصلاحيات" lead="كل دور شايف اللي محتاجه بس. التسويق مثلاً بيشوف أرقام الحملات من غير أرقام تليفونات المرضى." />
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
      <div className="gz-grid">
        <Card
          title="الأدوار"
          sub="كل دور بصلاحياته"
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
        <Card title="الأمان" sub="شغال على كل الحسابات" span={5}>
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
        <Card title="سجل التعديلات" sub="أي تعديل يرجع بضغطة" span={12}>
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
