import type { AdminViewServerProps } from 'payload'

import { can } from '../../access/permissions'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Empty, Pill, type Tone } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

type Localized = { ar?: string | null; en?: string | null } | string | null | undefined

type Row = { key: string; label: string; path: string; title: Localized; description: Localized; href: string }

const pick = (value: Localized, locale: 'ar' | 'en') =>
  typeof value === 'object' && value ? (value[locale] ?? '') : locale === 'ar' ? (value ?? '') : ''

function status(row: Row): { tone: Tone; label: string } {
  if (!pick(row.description, 'ar')) return { tone: 'danger', label: 'من غير وصف' }
  if (!pick(row.title, 'en') || !pick(row.description, 'en')) return { tone: 'warn', label: 'الإنجليزي ناقص' }
  return { tone: 'ok', label: 'كامل' }
}

export async function SeoView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'content')) return <Denied {...props} title="السيو واللغات" />

  const admin = req.payload.config.routes.admin
  const query = { limit: 100, depth: 0, locale: 'all' as const, draft: true, select: { title: true, slug: true, seo: true } as const, req }
  const [procedures, articles] = await Promise.all([
    req.payload.find({ collection: 'procedures', sort: '_order', ...query }),
    req.payload.find({ collection: 'articles', sort: '-updatedAt', ...query }),
  ])

  const rows: Row[] = [
    ...procedures.docs.map((doc) => ({
      key: `p-${doc.id}`,
      label: pick(doc.title as Localized, 'ar'),
      path: `/procedures/${doc.slug}`,
      title: doc.seo?.title as Localized,
      description: doc.seo?.description as Localized,
      href: `${admin}/collections/procedures/${doc.id}`,
    })),
    ...articles.docs.map((doc) => ({
      key: `a-${doc.id}`,
      label: pick(doc.title as Localized, 'ar'),
      path: `/articles/${doc.slug}`,
      title: doc.seo?.title as Localized,
      description: doc.seo?.description as Localized,
      href: `${admin}/collections/articles/${doc.id}`,
    })),
  ]

  return (
    <AdminPage {...props}>
      <Intro title="السيو واللغات" help="عنوان كل صفحة ووصفها وصورة المشاركة باللغتين. يتغير لون الحالة عند نقص أي بيانات." />
      <Card title="الصفحات" meta="العمليات والمقالات">
        {rows.length === 0 ? (
          <Empty title="لسه مفيش عمليات أو مقالات" />
        ) : (
          <div className="gz-table-wrap">
            <table className="gz-table">
              <thead>
                <tr>
                  <th>الصفحة</th>
                  <th>عنوان جوجل</th>
                  <th>الحالة</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const state = status(row)
                  return (
                    <tr key={row.key}>
                      <td>
                        <b>{row.label}</b>
                        <br />
                        <small className="gz-muted gz-ltr">{row.path}</small>
                      </td>
                      <td>{pick(row.title, 'ar') || <span className="gz-muted">—</span>}</td>
                      <td>
                        <Pill tone={state.tone}>{state.label}</Pill>
                      </td>
                      <td>
                        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={row.href}>
                          عدّل
                        </a>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <div className="gz-grid">
        <Card title="إعادة التوجيه" help="تحويل الروابط القديمة إلى صفحاتها الجديدة." span={6}>
          <Empty title="بتتضاف مع إطلاق واجهة الموقع">أي رابط قديم من الموقع الحالي هيتحول للصفحة الجديدة بتاعته بـ 301.</Empty>
        </Card>
        <Card title="بيانات جوجل" span={6}>
          <div className="gz-list">
            {['Schema للدكتور والعيادة والفروع', 'خريطة الموقع', 'النسخة الإنجليزي'].map((item) => (
              <div key={item} className="gz-list-row">
                <span className="gz-grow">
                  <b>{item}</b>
                </span>
                <Pill tone="info">مع إطلاق الموقع</Pill>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AdminPage>
  )
}
