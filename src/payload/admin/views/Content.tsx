import type { AdminViewServerProps, PayloadRequest } from 'payload'
import type { ReactNode } from 'react'

import { toCairoDate } from '@/lib/dates'
import type { Home, Media, SiteSetting } from '@/payload-types'

import { can } from '../../access/permissions'
import { addReelFromLink } from '../actions/content'
import { PhonePreview } from '../components/PhonePreview'
import { EditList } from '../edit/EditList'
import { EditField, EditToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { BRANCH_LABEL, formatDay } from '../labels'
import { Icon, type IconName } from '../shell/Icon'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Empty, Pill, type Tone } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

const TABS = [
  { id: 'hero', label: 'الواجهة' },
  { id: 'counters', label: 'العدادات' },
  { id: 'specialties', label: 'التخصصات' },
  { id: 'reels', label: 'الريلز' },
  { id: 'results', label: 'النتائج' },
  { id: 'doctor', label: 'عن الدكتور' },
  { id: 'footer', label: 'الفوتر' },
  { id: 'articles', label: 'المقالات' },
] as const

type TabId = (typeof TABS)[number]['id']

type Context = { req: PayloadRequest; admin: string; home: Home; site: SiteSetting; today: string; error?: string }

const REEL_SOURCE: Record<string, string> = { upload: 'رفع مباشر', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' }

function mediaUrl(media: number | Media | null | undefined): string | null {
  return typeof media === 'object' && media ? (media.thumbnailURL ?? media.url ?? null) : null
}

function Thumb({ media, icon, tall, blur }: { media?: number | Media | null; icon: IconName; tall?: boolean; blur?: boolean }) {
  const url = mediaUrl(media)
  const classes = ['gz-thumb', tall && 'gz-thumb--tall', blur && 'gz-thumb--blur'].filter(Boolean).join(' ')
  return <span className={classes}>{url ? <img src={url} alt="" loading="lazy" /> : <Icon name={icon} />}</span>
}

function titleOf(value: unknown, key: string): string {
  return typeof value === 'object' && value && key in value ? String((value as Record<string, unknown>)[key] ?? '') : ''
}

function NewButton({ href, label }: { href: string; label: string }) {
  return (
    <a className="gz-btn gz-btn--book gz-btn--sm" href={href}>
      <Icon name="plus" />
      {label}
    </a>
  )
}

function PublishState({ status }: { status?: 'draft' | 'published' | null }) {
  return status === 'published' ? <Pill tone="ok">منشور</Pill> : <Pill>مسودة</Pill>
}

async function Hero({ home, admin }: Context) {
  return (
    <Card title="الواجهة" sub="أول حاجة الزائر بيشوفها">
      <div className="gz-fields">
        <EditField slug="home" path="hero.eyebrow" label="السطر الصغير فوق العنوان" value={home.hero?.eyebrow} />
        <EditField slug="home" path="hero.title" label="العنوان" value={home.hero?.title} hint="بيظهر كلمة كلمة بتأثير الـ blur" />
      </div>
      <div className="gz-fields">
        <EditField slug="home" path="hero.text" kind="area" label="النص" value={home.hero?.text} />
      </div>
      <div className="gz-fields">
        <EditField slug="home" path="hero.primaryCta" label="نص زرار الحجز" value={home.hero?.primaryCta} />
        <EditField slug="home" path="hero.secondaryCta" label="الزرار التاني" value={home.hero?.secondaryCta} />
      </div>
      <div className="gz-list-row">
        <Thumb media={home.hero?.background} icon="image" />
        <span className="gz-grow">
          <b>صورة الخلفية</b>
          <small>صور العيادة الحقيقية بس · بتتفحص قبل الرفع</small>
        </span>
        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/globals/home`}>
          غيّر الصورة
        </a>
      </div>
    </Card>
  )
}

async function Counters({ home }: Context) {
  return (
    <Card title="العدادات" sub="أرقام حقيقية بس. الرقم اللي مش متأكد منه اخفيه">
      <EditList
        slug="home"
        path="counters"
        rows={(home.counters ?? []).map(({ id, value, suffix, label, visible }) => ({
          id,
          value,
          suffix: suffix ?? '',
          label,
          visible: visible ?? true,
        }))}
        columns={[
          { name: 'value', kind: 'number', label: 'الرقم', width: 64 },
          { name: 'suffix', kind: 'text', label: 'اللاحقة', width: 48 },
          { name: 'label', kind: 'text', label: 'العنوان' },
          { name: 'visible', kind: 'switch', label: 'ظاهر' },
        ]}
        blank={{ value: 0, suffix: '', label: '', visible: true }}
        addLabel="عداد جديد"
      />
    </Card>
  )
}

async function Specialties({ req, admin, home }: Context) {
  const { docs } = await req.payload.find({ collection: 'procedure-categories', sort: '_order', limit: 50, depth: 1, draft: true, req })
  const counts = await Promise.all(docs.map((doc) => req.payload.count({ collection: 'procedures', where: { category: { equals: doc.id } }, req })))
  return (
    <>
      <Card
        title="عجلة التخصصات"
        sub="الترتيب هنا هو ترتيب العجلة · العمليات نفسها جوه كل تخصص"
        action={<NewButton href={`${admin}/collections/procedure-categories/create`} label="تخصص جديد" />}
      >
        {docs.length === 0 ? (
          <Empty title="لسه مفيش تخصصات" />
        ) : (
          <div className="gz-item-list">
            {docs.map((doc, index) => (
              <div key={doc.id} className="gz-item">
                <Thumb media={doc.image} icon="image" />
                <div className="gz-grow">
                  <b>{doc.name}</b>
                  <small>
                    {doc.term && <span className="gz-ltr">{doc.term} · </span>}
                    <span className="gz-num">{counts[index]?.totalDocs ?? 0}</span> عمليات
                  </small>
                </div>
                <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/procedures?where[category][equals]=${doc.id}`}>
                  العمليات
                </a>
                <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/procedure-categories/${doc.id}`}>
                  عدّل
                </a>
              </div>
            ))}
          </div>
        )}
        <div className="gz-card-foot">
          <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/procedure-categories`}>
            غيّر الترتيب
          </a>
        </div>
      </Card>
      <Card title="إحساس العجلة">
        <EditToggle slug="home" path="dial.sound" label="صوت التكة" sub="بيشتغل بعد أول لمسة من الزائر" checked={home.dial?.sound} />
        <EditToggle slug="home" path="dial.haptics" label="الاهتزاز على الموبايل" checked={home.dial?.haptics} />
      </Card>
    </>
  )
}

async function Reels({ req, admin, error }: Context) {
  const { docs } = await req.payload.find({ collection: 'reels', sort: '_order', limit: 50, depth: 1, draft: true, req })
  return (
    <>
      <Card
        title="الريلز"
        sub="فيديو 9:16 · الزرار تحت كل ريل بيحجز العملية المرتبطة"
        action={<NewButton href={`${admin}/collections/reels/create`} label="ريل جديد" />}
      >
        {docs.length === 0 ? (
          <Empty title="لسه مفيش ريلز">ارفع فيديو أو الصق رابط إنستجرام أو تيك توك أو يوتيوب.</Empty>
        ) : (
          <div className="gz-item-list">
            {docs.map((doc) => (
              <a key={doc.id} className="gz-item" href={`${admin}/collections/reels/${doc.id}`}>
                <Thumb media={doc.cover} icon="play" tall />
                <div className="gz-grow">
                  <b>{doc.title}</b>
                  <small>{[REEL_SOURCE[doc.source ?? ''] ?? doc.source, titleOf(doc.procedure, 'title')].filter(Boolean).join(' · ')}</small>
                </div>
                <PublishState status={doc._status} />
              </a>
            ))}
          </div>
        )}
      </Card>
      <Card title="مصدر الريلز">
        <form action={addReelFromLink} className="gz-fields gz-fields--stack">
          <label className="gz-field">
            <span>الصق رابط إنستجرام أو تيك توك أو يوتيوب</span>
            <input name="url" type="url" dir="ltr" required placeholder="https://www.instagram.com/reel/…" />
            <small data-tone={error ? 'danger' : undefined}>
              {error ? 'الرابط لازم يكون من إنستجرام أو تيك توك أو يوتيوب' : 'بيتعمل ريل مسودة وتكمّل الغلاف والعملية'}
            </small>
          </label>
          <button type="submit" className="gz-btn gz-btn--ghost gz-btn--sm">
            <Icon name="plus" />
            ضيف الريل
          </button>
        </form>
        <div className="gz-toggle-row">
          <span>
            <b>اسحب أي ريل جديد من @ghazaly.clinic كمسودة</b>
            <small>المرحلة 2 · محتاج ربط Instagram</small>
          </span>
          <Pill tone="info">المرحلة 2</Pill>
        </div>
      </Card>
    </>
  )
}

function consentState(status: string | null | undefined, expiresAt: string | null | undefined, today: string): { tone: Tone; label: string } {
  if (status !== 'granted')
    return { tone: status === 'pending' ? 'neutral' : 'danger', label: status === 'pending' ? 'مستنية موافقة' : 'الموافقة مش سارية' }
  if (expiresAt && expiresAt.slice(0, 10) <= today) return { tone: 'danger', label: 'الموافقة خلصت' }
  return { tone: 'ok', label: 'الموافقة سارية' }
}

async function Results({ req, admin, home, today }: Context) {
  const { docs } = await req.payload.find({ collection: 'case-studies', sort: '_order', limit: 50, depth: 1, draft: true, req })
  return (
    <>
      <Card
        title="قبل وبعد"
        sub="الصورة ما تتنشرش من غير موافقة سارية، وبتتشال لوحدها لما الموافقة تنتهي"
        action={<NewButton href={`${admin}/collections/case-studies/create`} label="حالة جديدة" />}
      >
        {docs.length === 0 ? (
          <Empty title="لسه مفيش حالات" />
        ) : (
          <div className="gz-item-list">
            {docs.map((doc) => {
              const state = consentState(doc.consent?.status, doc.consent?.expiresAt, today)
              return (
                <a key={doc.id} className="gz-item" href={`${admin}/collections/case-studies/${doc.id}`}>
                  <Thumb media={doc.before} icon="image" blur />
                  <Thumb media={doc.after} icon="image" blur />
                  <div className="gz-grow">
                    <b>{titleOf(doc.procedure, 'title') || doc.label}</b>
                    <small>
                      {[
                        doc.branch && BRANCH_LABEL[doc.branch],
                        doc.consent?.expiresAt && `الموافقة لحد ${formatDay(doc.consent.expiresAt.slice(0, 10))}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </div>
                  <Pill tone={state.tone}>{state.label}</Pill>
                </a>
              )
            })}
          </div>
        )}
      </Card>
      <div className="gz-actions">
        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/case-studies?where[consent.status][equals]=pending`}>
          ابعت لينك موافقة للمريض
        </a>
      </div>
      <Card title="بوابة الموافقة على الموقع" sub="الكلام اللي بيظهر قبل ما الزائر يشوف الصور">
        <EditField slug="home" path="resultsGateText" kind="area" label="نص البوابة" value={home.resultsGateText} />
        <div className="gz-toggle-row">
          <span>
            <b>تغبيش تلقائي لحد ما الزائر يوافق</b>
            <small>ثابت على الموقع ومينفعش يتقفل</small>
          </span>
          <Pill tone="ok">دايماً شغال</Pill>
        </div>
        <div className="gz-toggle-row">
          <span>
            <b>مسح بيانات المكان من الصور</b>
            <small>أي صورة بتترفع بتتنضف من الـ GPS وبيانات الكاميرا</small>
          </span>
          <Pill tone="ok">دايماً شغال</Pill>
        </div>
      </Card>
    </>
  )
}

async function Doctor({ home, site }: Context) {
  return (
    <Card title="عن الدكتور">
      <div className="gz-fields">
        <EditField slug="site-settings" path="doctorTitle" label="اللقب الرسمي" value={site.doctorTitle} />
        <EditField slug="home" path="doctor.name" label="الاسم" value={home.doctor?.name} />
      </div>
      <div className="gz-fields">
        <EditField slug="home" path="doctor.text" kind="area" label="النبذة" value={home.doctor?.text} />
      </div>
      <div className="gz-fields">
        <EditField slug="home" path="doctor.quote" kind="area" label="كلمة الدكتور" value={home.doctor?.quote} />
      </div>
      <p className="gz-muted">المؤهلات والمعلومات السريعة</p>
      <EditList
        slug="home"
        path="doctor.facts"
        rows={(home.doctor?.facts ?? []).map(({ id, label, value }) => ({ id, label, value }))}
        columns={[
          { name: 'label', kind: 'text', label: 'العنوان' },
          { name: 'value', kind: 'text', label: 'القيمة' },
        ]}
        blank={{ label: '', value: '' }}
        addLabel="سطر جديد"
      />
    </Card>
  )
}

async function Footer({ home, site }: Context) {
  return (
    <Card title="الفوتر">
      <div className="gz-fields">
        <EditField slug="home" path="footerQuestion" label="السؤال الكبير" value={home.footerQuestion} />
        <EditField slug="site-settings" path="whatsapp" label="واتساب" value={site.whatsapp} dir="ltr" />
      </div>
      <div className="gz-fields">
        <EditField slug="site-settings" path="instagram" label="إنستجرام" value={site.instagram} dir="ltr" />
        <EditField slug="site-settings" path="tiktok" label="تيك توك" value={site.tiktok} dir="ltr" />
        <EditField slug="site-settings" path="youtube" label="يوتيوب" value={site.youtube} dir="ltr" />
        <EditField slug="site-settings" path="facebook" label="فيسبوك" value={site.facebook} dir="ltr" />
      </div>
      <div className="gz-fields">
        <EditField slug="site-settings" path="slogan" label="الشعار" value={site.slogan} hint="بيظهر بخط Bodoni مائل" dir="ltr" />
      </div>
    </Card>
  )
}

async function Articles({ req, admin }: Context) {
  const { docs } = await req.payload.find({ collection: 'articles', sort: '-updatedAt', limit: 30, depth: 0, draft: true, req })
  return (
    <Card title="المقالات" sub="مسودة · مجدولة · منشورة" action={<NewButton href={`${admin}/collections/articles/create`} label="مقال جديد" />}>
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

const PANES: Record<TabId, (context: Context) => Promise<ReactNode>> = {
  hero: Hero,
  counters: Counters,
  specialties: Specialties,
  reels: Reels,
  results: Results,
  doctor: Doctor,
  footer: Footer,
  articles: Articles,
}

const USES_HOME: ReadonlySet<TabId> = new Set(['hero', 'counters', 'specialties', 'results', 'doctor', 'footer'])

export async function ContentView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'content')) return <Denied {...props} title="المحتوى" />

  const admin = req.payload.config.routes.admin
  const requested = props.searchParams?.tab
  const tab: TabId = TABS.find((item) => item.id === requested)?.id ?? 'hero'
  const [home, site, reels] = await Promise.all([
    req.payload.findGlobal({ slug: 'home', depth: 1, draft: true, locale: 'ar', req }),
    req.payload.findGlobal({ slug: 'site-settings', depth: 0, locale: 'ar', req }),
    req.payload.find({ collection: 'reels', sort: '_order', limit: 3, depth: 0, select: { title: true }, req }),
  ])
  const error = typeof props.searchParams?.error === 'string' ? props.searchParams.error : undefined
  const pane = await PANES[tab]({ req, admin, home, site, today: toCairoDate(new Date()), error })

  return (
    <AdminPage {...props}>
      <Intro title="محتوى الموقع" lead="كل نص وصورة وريل على الموقع. تعديلات الصفحة الرئيسية بتتحفظ مسودة وبتظهر في المعاينة جنبك قبل ما تنشر." />
      <nav className="gz-tabs" aria-label="أقسام المحتوى">
        {TABS.map((item) => (
          <a key={item.id} className="gz-tab" href={`?tab=${item.id}`} aria-current={item.id === tab ? 'page' : undefined}>
            {item.label}
          </a>
        ))}
      </nav>
      <EditScope drafts={USES_HOME.has(tab)}>
        <div className="gz-editor">
          <div className="gz-editor__pane">{pane}</div>
          <PhonePreview hero={home.hero ?? {}} counters={home.counters ?? []} reels={reels.docs.map((reel) => reel.title)} />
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
