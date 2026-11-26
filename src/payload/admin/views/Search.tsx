import type { AdminViewServerProps, CollectionSlug, PayloadRequest, Where } from 'payload'
import { z } from 'zod'

import { Icon, type IconName } from '../shell/Icon'
import { Intro } from '../ui/Intro'
import { AdminPage } from './AdminPage'

type Source = { collection: CollectionSlug; label: string; icon: IconName; fields: string[]; title: string }

const SOURCES: Source[] = [
  { collection: 'booking-drafts', label: 'العملاء', icon: 'users', fields: ['patientName', 'phone'], title: 'patientName' },
  { collection: 'procedures', label: 'العمليات', icon: 'spark', fields: ['title'], title: 'title' },
  { collection: 'case-studies', label: 'قبل وبعد', icon: 'compare', fields: ['label'], title: 'label' },
  { collection: 'reels', label: 'الريلز', icon: 'play', fields: ['title'], title: 'title' },
  { collection: 'articles', label: 'المقالات', icon: 'article', fields: ['title'], title: 'title' },
  { collection: 'faqs', label: 'الأسئلة الشائعة', icon: 'question', fields: ['question'], title: 'question' },
  { collection: 'users', label: 'الفريق', icon: 'users', fields: ['name', 'email'], title: 'name' },
]

const RESULTS_PER_SOURCE = 6

const query = z.string().trim().min(2).max(80)

type Hit = { id: string | number; title: string }

async function searchIn(source: Source, term: string, req: PayloadRequest): Promise<Hit[]> {
  const where: Where = { or: source.fields.map((field) => ({ [field]: { like: term } })) }
  try {
    const { docs } = await req.payload.find({
      collection: source.collection,
      where,
      limit: RESULTS_PER_SOURCE,
      depth: 0,
      overrideAccess: false,
      user: req.user,
      req,
    })
    return docs.map((doc) => {
      const record = doc as unknown as Record<string, unknown>
      const fallback = source.fields.map((field) => record[field]).find((value) => typeof value === 'string' && value)
      return { id: doc.id, title: String(record[source.title] || fallback || doc.id) }
    })
  } catch {
    return []
  }
}

export async function SearchView(props: AdminViewServerProps) {
  const { req, permissions } = props.initPageResult
  const admin = req.payload.config.routes.admin
  const raw = typeof props.searchParams?.q === 'string' ? props.searchParams.q : ''
  const parsed = query.safeParse(raw)
  const sources = SOURCES.filter((source) => permissions.collections?.[source.collection]?.read)
  const results = parsed.success ? await Promise.all(sources.map((source) => searchIn(source, parsed.data, req))) : []
  const found = results.some((hits) => hits.length > 0)

  return (
    <AdminPage {...props}>
      <Intro title="البحث" lead={parsed.success ? `نتايج «${parsed.data}»` : 'اكتب حرفين على الأقل في البحث اللي فوق.'} />
      {parsed.success && !found && <p className="gz-muted">مفيش نتايج. جرّب كلمة تانية أو جزء من رقم الموبايل.</p>}
      <div className="gz-grid">
        {sources.map((source, index) =>
          results[index]?.length ? (
            <section key={source.collection} className="gz-card">
              <header className="gz-card__head">
                <h2>{source.label}</h2>
              </header>
              <ul className="gz-list">
                {results[index].map((hit) => (
                  <li key={hit.id}>
                    <a className="gz-alert" href={`${admin}/collections/${source.collection}/${hit.id}`}>
                      <Icon name={source.icon} />
                      <span>
                        <b>{hit.title}</b>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null,
        )}
      </div>
    </AdminPage>
  )
}
