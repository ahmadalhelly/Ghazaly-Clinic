import type { AdminViewServerProps } from 'payload'

import { can } from '../../access/permissions'
import { loadBackupStatus } from '../backup-status'
import { EditField, EditToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { formatDateTime } from '../labels'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Pill } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

const LEGAL = ['سياسة الخصوصية', 'الشروط والأحكام', 'سياسة الموافقة على نشر الصور']

export async function SettingsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'settings')) return <Denied {...props} title="الإعدادات العامة" />

  const admin = req.payload.config.routes.admin
  const [site, backups] = await Promise.all([
    req.payload.findGlobal({ slug: 'site-settings', depth: 0, locale: 'ar', req }),
    can(req.user, 'backups') ? loadBackupStatus(req) : null,
  ])
  const backupOk = backups && backups.health.state === 'ok' && backups.lastRun?.status !== 'failed'

  return (
    <AdminPage {...props}>
      <Intro title="الإعدادات العامة" help="بيانات العيادة والصفحات القانونية ووضع الصيانة والنسخ الاحتياطي." />
      <EditScope>
        <div className="gz-grid">
          <Card title="بيانات العيادة" span={7}>
            <div className="gz-fields">
              <EditField slug="site-settings" path="clinicName" label="الاسم" value={site.clinicName} />
              <EditField slug="site-settings" path="whatsapp" label="واتساب" value={site.whatsapp} dir="ltr" />
              <EditField slug="site-settings" path="responseHours" label="ساعات الرد" value={site.responseHours} />
            </div>
          </Card>
          <Card title="الصيانة" span={5}>
            <EditToggle
              slug="site-settings"
              path="maintenance.enabled"
              label="وضع الصيانة"
              help="عند التفعيل يرى الزائر رسالة الصيانة وزر واتساب فقط."
              checked={site.maintenance?.enabled}
            />
            <div className="gz-fields">
              <EditField slug="site-settings" path="maintenance.message" kind="area" label="الرسالة" value={site.maintenance?.message} />
            </div>
          </Card>
          <Card title="الصفحات القانونية" span={7}>
            <div className="gz-list">
              {LEGAL.map((page) => (
                <a key={page} className="gz-list-row" href={`${admin}/globals/site-settings`}>
                  <span className="gz-grow">
                    <b>{page}</b>
                    <small>من تبويب «الصيانة والصفحات القانونية»</small>
                  </span>
                  <span className="gz-btn gz-btn--ghost gz-btn--sm">عدّل</span>
                </a>
              ))}
            </div>
          </Card>
          {backups && (
            <Card title="النسخ الاحتياطي" help="نسخة تلقائية كل ليلة على الخادم، ونسخة إضافية على Google Drive عند الطلب." span={5}>
              <div className="gz-list">
                <div className="gz-list-row">
                  <span className="gz-grow">
                    <b>آخر نسخة يومية</b>
                    <small className="gz-num">{backups.health.lastSuccessAt ? formatDateTime(backups.health.lastSuccessAt) : 'لسه مفيش'}</small>
                  </span>
                  <Pill tone={backupOk ? 'ok' : 'warn'}>{backupOk ? 'تمام' : 'محتاج نظرة'}</Pill>
                </div>
              </div>
              <div className="gz-card-foot">
                <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/backups`}>
                  خد نسخة دلوقتي
                </a>
                <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/backups#restore`}>
                  استرجاع
                </a>
              </div>
            </Card>
          )}
        </div>
      </EditScope>
    </AdminPage>
  )
}
