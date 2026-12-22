import type { AdminViewServerProps } from 'payload'

import { PERMISSION_LABELS, PERMISSIONS, type Permission } from '@/domain/permission'
import { ROLE_PRESETS } from '@/domain/role-presets'
import type { Role } from '@/payload-types'

import { accessEnded } from '@/domain/temporary-access'
import { staffPhotoUrl } from '@/features/staff-photo/photo-url'
import { isTwoFactorOn, isTwoFactorRequired } from '@/features/two-factor/two-factor-service'

import { can, canGrant, effectivePermissions, isOwnerUser } from '../../access/permissions'
import { restoreGlobalVersion } from '../actions/globals'
import { addPresetRoles } from '../actions/roles'
import { resetMemberTwoFactor, setTwoFactorRequired, signOutOtherDevices } from '../actions/security'
import { ConfirmButton } from '../components/ConfirmButton'
import { InvitesCard } from '../components/InvitesCard'
import { ResetLinkButton } from '../components/ResetLinkButton'
import { loadInvites } from '../data/invites'
import { loadRecentVersions } from '../data/versions'
import { formatAccessEnd, formatDateTime } from '../labels'
import { Icon } from '../shell/Icon'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Avatar, Empty, Pill } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

function scopeOf(role: Role | null, owner: boolean, revoked: readonly Permission[] = [], extra: readonly Permission[] = []): string[] {
  if (owner) return ['كل الصلاحيات', 'تحديث الموقع', 'إدارة الملاك']
  const granted = effectivePermissions({ role, revokedPermissions: [...revoked], extraPermissions: [...extra] }).filter((permission) =>
    PERMISSIONS.includes(permission),
  )
  if (granted.length === 0) return ['لا توجد صلاحيات']
  return granted.map((permission) => PERMISSION_LABELS[permission])
}

// Each permission sits in its own small box, so a long list reads one item at a time and wraps on a phone.
function PermissionChips({ labels, tone }: { labels: string[]; tone?: 'revoked' | 'extra' }) {
  return (
    <ul className="gz-perm-chips" data-tone={tone}>
      {labels.map((label) => (
        <li key={label}>{label}</li>
      ))}
    </ul>
  )
}

const SECURITY = [
  { label: 'تسجيل كل محاولة دخول', sub: 'الجهاز والمتصفح والـ IP، في سجل النشاط' },
  { label: 'إيقاف التخمين بعد 5 محاولات غلط', sub: 'ربع ساعة للجهاز ده، والحساب نفسه ما بيتقفلش' },
  { label: 'الجلسة بتخلص بعد شهر من غير استخدام', sub: 'وتغيير كلمة السر بيخرّج باقي الأجهزة' },
  { label: 'الكوكيز Lax و Secure', sub: 'لا يمكن استخدام الجلسة في طلبات من موقع آخر' },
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
  const owner = isOwnerUser(req.user)
  const roleNames = new Set(roles.docs.map((role) => role.name.trim()))
  const missingPresets = ROLE_PRESETS.filter((preset) => !roleNames.has(preset.name)).length
  const [twoFactorRequired, twoFactorOn] = await Promise.all([
    isTwoFactorRequired(req.payload),
    Promise.all(users.docs.map((member) => isTwoFactorOn(req.payload, member.id))),
  ])
  const canReset = (member: (typeof users.docs)[number]) => {
    const role = typeof member.role === 'object' ? member.role : null
    return owner || (!member.isOwner && canGrant(req.user, role?.permissions ?? []))
  }

  return (
    <AdminPage {...props}>
      <Intro
        title="الفريق والصلاحيات"
        help="لكل دور صلاحيات محددة لا يرى خارجها. فريق التسويق مثلًا يطّلع على نتائج الحملات دون أرقام هواتف المرضى."
      />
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
                <th>التحقق بخطوتين</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.docs.map((member, index) => {
                const role = typeof member.role === 'object' ? member.role : null
                return (
                  <tr key={member.id}>
                    <td>
                      <div className="gz-who">
                        <Avatar name={member.name} photo={staffPhotoUrl(member.id, member.photoAt)} />
                        <div>
                          <b>{member.name}</b>
                          <small className="gz-ltr">{member.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="gz-pills">
                        <Pill tone="gold">{member.isOwner ? 'المالك' : (role?.name ?? 'من غير دور')}</Pill>
                        {member.suspended && <Pill tone="warn">موقوف</Pill>}
                        {!member.isOwner && member.accessUntil && (
                          <Pill tone={accessEnded(member) ? 'danger' : 'info'}>{accessEnded(member) ? 'مدته خلصت' : 'مؤقت'}</Pill>
                        )}
                      </div>
                      {!member.isOwner && member.accessUntil && <small className="gz-table-note">{formatAccessEnd(member.accessUntil)}</small>}
                    </td>
                    <td>
                      <PermissionChips
                        labels={scopeOf(role, Boolean(member.isOwner), member.revokedPermissions ?? [], member.extraPermissions ?? [])}
                      />
                      {!member.isOwner && (member.extraPermissions?.length ?? 0) > 0 && (
                        <>
                          <small className="gz-table-note">زيادة على دوره:</small>
                          <PermissionChips tone="extra" labels={(member.extraPermissions ?? []).map((permission) => PERMISSION_LABELS[permission])} />
                        </>
                      )}
                      {!member.isOwner && (member.revokedPermissions?.length ?? 0) > 0 && (
                        <>
                          <small className="gz-table-note">مسحوب منه:</small>
                          <PermissionChips
                            tone="revoked"
                            labels={(member.revokedPermissions ?? []).map((permission) => PERMISSION_LABELS[permission])}
                          />
                        </>
                      )}
                    </td>
                    <td>
                      {twoFactorOn[index] ? (
                        <div className="gz-who">
                          <Pill tone="ok">مفعّل</Pill>
                          {canReset(member) && (
                            <form action={resetMemberTwoFactor}>
                              <input type="hidden" name="id" value={member.id} />
                              <ConfirmButton className="gz-btn gz-btn--ghost gz-btn--sm" confirmLabel="متأكد؟">
                                ابدأ من جديد
                              </ConfirmButton>
                            </form>
                          )}
                        </div>
                      ) : (
                        <Pill tone={twoFactorRequired ? 'warn' : 'neutral'}>{twoFactorRequired ? 'هيفعّله أول دخول' : 'مش مفعّل'}</Pill>
                      )}
                    </td>
                    <td>
                      <div className="gz-row-actions">
                        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/users/${member.id}`}>
                          عدّل
                        </a>
                        {member.id !== req.user?.id && canReset(member) && <ResetLinkButton memberId={member.id} />}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <InvitesCard
        invites={invites}
        roles={grantable}
        notice={typeof props.searchParams?.invite === 'string' ? props.searchParams.invite : undefined}
      />
      <div className="gz-grid">
        <Card
          title="الأدوار"
          help="عدّل صلاحيات أي دور من صفحته فتسري على كل أعضائه. ولسحب صلاحية من عضو واحد دون تغيير دوره، افتح حسابه واختر الصلاحية من «صلاحيات مسحوبة من الدور»."
          span={7}
          action={
            <div className="gz-actions">
              {owner && missingPresets > 0 && (
                <form action={addPresetRoles}>
                  <button type="submit" className="gz-btn gz-btn--ghost gz-btn--sm">
                    الأدوار الجاهزة
                  </button>
                </form>
              )}
              <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/roles/create`}>
                <Icon name="plus" />
                دور جديد
              </a>
            </div>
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
            <div className="gz-list-row">
              <span className="gz-grow">
                <b>التحقق بخطوتين لكل الفريق</b>
                <small>كود من تطبيق على الموبايل بعد كلمة السر، ومعاه أكواد طوارئ</small>
              </span>
              {owner ? (
                <form action={setTwoFactorRequired}>
                  {!twoFactorRequired && <input type="hidden" name="required" value="on" />}
                  <ConfirmButton className="gz-btn gz-btn--ghost gz-btn--sm" confirmLabel="متأكد؟">
                    {twoFactorRequired ? 'خليه اختياري' : 'خليه إلزامي'}
                  </ConfirmButton>
                </form>
              ) : null}
              <Pill tone={twoFactorRequired ? 'ok' : 'warn'}>{twoFactorRequired ? 'إلزامي' : 'اختياري'}</Pill>
            </div>
            {!twoFactorRequired && req.user && !(await isTwoFactorOn(req.payload, req.user.id)) && (
              <a className="gz-list-row" href={`/two-factor?setup=1&next=${encodeURIComponent(`${admin}/team`)}`}>
                <span className="gz-grow">
                  <b>فعّله لحسابك</b>
                  <small>دقيقة واحدة من الموبايل</small>
                </span>
              </a>
            )}
            <div className="gz-list-row">
              <span className="gz-grow">
                <b>اقفل حسابي على باقي الأجهزة</b>
                <small>لو موبايل ضاع أو جهاز حد تاني فضل مفتوح عليه. الجهاز ده بس هيفضل داخل.</small>
              </span>
              <form action={signOutOtherDevices}>
                <ConfirmButton className="gz-btn gz-btn--ghost gz-btn--sm" confirmLabel="متأكد؟">
                  اقفل
                </ConfirmButton>
              </form>
            </div>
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
        <Card
          title="نسخ الإعدادات"
          help="كل تعديل في الإعدادات محفوظ بنسخته، ويمكن استرجاع أي نسخة سابقة."
          span={12}
          action={
            <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/activity`}>
              سجل النشاط كامل
            </a>
          }
        >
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
