import { SECTION_ANCHORS } from '@/domain/custom-section'
import { HOME_SECTIONS } from '@/payload/globals/Home'

import { EditList } from '../../edit/EditList'
import { formatDay } from '../../labels'
import { Card } from '../../ui/Card'
import { Empty } from '../../ui/Status'
import { type Context, NewButton, PublishState } from './parts'

export async function Articles({ req, admin }: Context) {
  const { docs } = await req.payload.find({ collection: 'articles', sort: '-updatedAt', limit: 30, depth: 0, draft: true, req })
  return (
    <Card title="المقالات" meta="مسودة · مجدولة · منشورة" action={<NewButton href={`${admin}/collections/articles/create`} label="مقال جديد" />}>
      {docs.length === 0 ? (
        <Empty title="لسه مفيش مقالات" />
      ) : (
        <div className="gz-list">
          {docs.map((doc) => (
            <a key={doc.id} className="gz-list-row" href={`${admin}/collections/articles/${doc.id}`}>
              <span className="gz-grow">
                <b>{doc.title}</b>
                <small>{doc.publishedAt ? formatDay(doc.publishedAt.slice(0, 10)) : 'من غير تاريخ نشر'}</small>
              </span>
              <PublishState status={doc._status} />
            </a>
          ))}
        </div>
      )}
    </Card>
  )
}

const ANCHOR_LABEL: Record<string, string> = Object.fromEntries(SECTION_ANCHORS.map(({ value, label }) => [value, label]))

const BLOCK_LABEL: Record<string, string> = { wheel: 'عجلة كروت', text: 'نص', imageText: 'صورة ونص' }

const HOME_SECTION_LABEL = Object.fromEntries(HOME_SECTIONS.map((section) => [section.value, section.label]))

export async function Sections({ req, admin, home }: Context) {
  const [sections, pages] = await Promise.all([
    req.payload.find({ collection: 'site-sections', sort: '_order', limit: 100, depth: 0, draft: true, req }),
    req.payload.find({ collection: 'pages', sort: '_order', limit: 100, depth: 0, draft: true, req }),
  ])
  return (
    <>
      <Card title="ترتيب أقسام الرئيسية" help="اسحب لتغيير الترتيب، وأوقف أي قسم لإخفائه. تظهر الأقسام المضافة بعد القسم المحدد لكل منها.">
        <EditList
          slug="home"
          path="sections"
          rows={(home.sections ?? []).map(({ id, section, visible }) => ({ id, section, visible: visible ?? true }))}
          columns={[
            { name: 'section', kind: 'label', label: 'القسم', options: HOME_SECTION_LABEL },
            { name: 'visible', kind: 'switch', label: 'ظاهر' },
          ]}
        />
      </Card>
      <Card
        title="الأقسام"
        help="أنواع الأقسام: عجلة بطاقات، نص، صورة ونص. يمكن عرض القسم في الصفحة الرئيسية في الموضع الذي تحدده، أو إضافته إلى صفحة."
        action={<NewButton href={`${admin}/collections/site-sections/create`} label="قسم جديد" />}
      >
        {sections.docs.length === 0 ? (
          <Empty title="لسه مفيش أقسام. اعمل قسم واختار نوعه «عجلة كروت» عشان تعمل عجلة جديدة." />
        ) : (
          <div className="gz-list">
            {sections.docs.map((doc) => (
              <a key={doc.id} className="gz-list-row" href={`${admin}/collections/site-sections/${doc.id}`}>
                <span className="gz-grow">
                  <b>{doc.name}</b>
                  <small>
                    {[...new Set(doc.blocks.map((block) => BLOCK_LABEL[block.blockType]))].join(' + ')} ·{' '}
                    {doc.anchor ? `الرئيسية ${ANCHOR_LABEL[doc.anchor]}` : 'للصفحات بس'}
                  </small>
                </span>
                <PublishState status={doc._status} />
              </a>
            ))}
          </div>
        )}
        <div className="gz-card-foot">
          <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/site-sections`}>
            غيّر الترتيب
          </a>
        </div>
      </Card>
      <Card
        title="الصفحات"
        help="لكل صفحة رابط مستقل، وتتكوّن من الأقسام التي تختارها."
        action={<NewButton href={`${admin}/collections/pages/create`} label="صفحة جديدة" />}
      >
        {pages.docs.length === 0 ? (
          <Empty title="لسه مفيش صفحات" />
        ) : (
          <div className="gz-list">
            {pages.docs.map((doc) => (
              <a key={doc.id} className="gz-list-row" href={`${admin}/collections/pages/${doc.id}`}>
                <span className="gz-grow">
                  <b>{doc.title}</b>
                  <small className="gz-ltr">/{doc.slug}</small>
                </span>
                <PublishState status={doc._status} />
              </a>
            ))}
          </div>
        )}
      </Card>
    </>
  )
}
