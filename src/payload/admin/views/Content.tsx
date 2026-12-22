import type { AdminViewServerProps, PayloadRequest } from 'payload'
import type { ReactNode } from 'react'

import { titleFromCaption } from '@/features/reels/import-reels'
import { isWaiting } from '@/domain/publish-time'
import { toCairoDate } from '@/lib/dates'
import type { Reel } from '@/payload-types'

import { can } from '../../access/permissions'
import { PhonePreview, type PreviewReel } from '../components/PhonePreview'
import { EditScope } from '../edit/EditScope'
import { Intro } from '../ui/Intro'
import { AdminPage, Denied } from './AdminPage'
import { Counters, Doctor, Footer, Hero, Specialties } from './content/HomePanes'
import { coverProxy, pageReelsOnce } from './content/PageReels'
import { Articles, Sections } from './content/PagesPanes'
import { Reels } from './content/ReelsPane'
import { Results } from './content/ResultsPane'
import { type Context, PARAM_KEYS, type Params, TABS, type TabId } from './content/parts'

const PANES: Record<TabId, (context: Context) => Promise<ReactNode>> = {
  hero: Hero,
  counters: Counters,
  specialties: Specialties,
  reels: Reels,
  results: Results,
  doctor: Doctor,
  footer: Footer,
  articles: Articles,
  sections: Sections,
}

function toPreviewReel(reel: Reel): PreviewReel {
  const procedure = typeof reel.procedure === 'object' ? reel.procedure : null
  const category = procedure && typeof procedure.category === 'object' ? procedure.category : null
  return {
    id: String(reel.id),
    title: reel.title,
    tag: category?.name || 'الكشف',
    cover: typeof reel.cover === 'object' && reel.cover ? (reel.cover.sizes?.card?.url ?? reel.cover.url ?? null) : null,
    draft: reel._status !== 'published',
    waiting: isWaiting(reel.publishAt),
  }
}

async function focusedReel(req: PayloadRequest, params: Params, loaded: PreviewReel[]): Promise<PreviewReel | null> {
  if (params.reel) return loaded.find((reel) => reel.id === params.reel) ?? (await findReel(req, params.reel))
  if (!params.preview) return null
  const page = await pageReelsOnce(req.payload)
  const candidate = page.state === 'ok' ? page.reels.find((reel) => reel.key === params.preview) : undefined
  return candidate
    ? {
        id: candidate.key,
        title: titleFromCaption(candidate.caption, candidate.platform),
        tag: 'الكشف',
        cover: coverProxy(candidate.thumbnail),
        draft: true,
      }
    : null
}

async function findReel(req: PayloadRequest, id: string): Promise<PreviewReel | null> {
  if (!/^\d{1,12}$/.test(id)) return null
  const reel = await req.payload.findByID({ collection: 'reels', id: Number(id), depth: 2, draft: true, req, disableErrors: true })
  return reel ? toPreviewReel(reel) : null
}

const USES_HOME: ReadonlySet<TabId> = new Set(['hero', 'counters', 'specialties', 'results', 'doctor', 'footer', 'sections'])

type Layout = { title: string; help: string; tabs: boolean }

const CONTENT_LAYOUT: Layout = {
  title: 'محتوى الموقع',
  help: 'جميع نصوص الموقع وصوره. تُحفظ تعديلات الصفحة الرئيسية كمسودة وتظهر في المعاينة قبل النشر.',
  tabs: true,
}

const REELS_LAYOUT: Layout = {
  title: 'الريلز',
  help: 'استيراد ريلز فيسبوك وإنستجرام، وتحديد أماكن ظهورها على الموقع، ثم نشرها.',
  tabs: false,
}

async function ContentPage(props: AdminViewServerProps, tab: TabId, layout: Layout) {
  const { req } = props.initPageResult
  if (!can(req.user, 'content')) return <Denied {...props} title={layout.title} />

  const admin = req.payload.config.routes.admin
  const params = Object.fromEntries(
    PARAM_KEYS.flatMap((key) => {
      const value = props.searchParams?.[key]
      return typeof value === 'string' ? [[key, value]] : []
    }),
  ) as Params
  const onReels = tab === 'reels'
  const [home, site, reels] = await Promise.all([
    req.payload.findGlobal({ slug: 'home', depth: 1, draft: true, locale: 'ar', req }),
    req.payload.findGlobal({ slug: 'site-settings', depth: 0, locale: 'ar', req }),
    req.payload.find({ collection: 'reels', sort: '_order', limit: onReels ? 12 : 4, depth: 2, draft: onReels, req }),
  ])
  const previewReels = reels.docs.map(toPreviewReel)
  const focus = onReels ? await focusedReel(req, params, previewReels) : null
  const pane = await PANES[tab]({ req, admin, home, site, today: toCairoDate(new Date()), params })

  return (
    <AdminPage {...props}>
      <Intro title={layout.title} help={layout.help} />
      {layout.tabs && (
        <nav className="gz-tabs" aria-label="أقسام المحتوى">
          {TABS.map((item) => (
            <a
              key={item.id}
              className="gz-tab"
              href={item.id === 'reels' ? `${admin}/reels` : `?tab=${item.id}`}
              aria-current={item.id === tab ? 'page' : undefined}
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
      <EditScope drafts={USES_HOME.has(tab)}>
        <div className="gz-editor">
          <div className="gz-editor__pane">{pane}</div>
          <PhonePreview hero={home.hero ?? {}} counters={home.counters ?? []} reels={previewReels} focus={focus} />
        </div>
      </EditScope>
      <p className="gz-muted">
        كل الحقول (الصور والترتيب المتقدم): <a href={`${admin}/globals/home`}>الصفحة الرئيسية</a> ·{' '}
        <a href={`${admin}/collections/procedures`}>العمليات</a> · <a href={`${admin}/collections/faqs`}>الأسئلة الشائعة</a> ·{' '}
        <a href={`${admin}/collections/media`}>الصور والفيديو</a>
      </p>
    </AdminPage>
  )
}

export async function ContentView(props: AdminViewServerProps) {
  const requested = props.searchParams?.tab
  const tab: TabId = TABS.find((item) => item.id === requested && item.id !== 'reels')?.id ?? 'hero'
  return ContentPage(props, tab, CONTENT_LAYOUT)
}

export async function ReelsView(props: AdminViewServerProps) {
  return ContentPage(props, 'reels', REELS_LAYOUT)
}
