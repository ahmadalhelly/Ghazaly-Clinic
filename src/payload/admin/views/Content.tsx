import type { AdminViewServerProps, PayloadRequest } from 'payload'
import { cache, type ReactNode } from 'react'

import { importedLinks, loadPageReels, titleFromCaption } from '@/features/reels/import-reels'
import { matchesReelFilter, type ReelFilter } from '@/features/reels/reel-filter'
import { SECTION_ANCHORS } from '@/domain/custom-section'
import { HOME_SECTIONS } from '@/payload/globals/Home'
import { REEL_PLACEMENT_LABEL, REEL_PLACEMENTS, type ReelPlacement } from '@/domain/reel'
import { toCairoDate } from '@/lib/dates'
import type { SocialReel } from '@/lib/social/meta'
import { PLATFORM_NAME } from '@/lib/social/platforms'
import type { Home, Media, Reel, SiteSetting } from '@/payload-types'

import { can } from '../../access/permissions'
import { addReelFromLink, deleteReels, importPageReels, pullReelMedia, setReelsStatus } from '../actions/content'
import { ConfirmButton } from '../components/ConfirmButton'
import { PhonePreview, type PreviewReel } from '../components/PhonePreview'
import { ReelPickFilter } from '../components/ReelPickFilter'
import { SelectAll } from '../components/SelectAll'
import { EditList } from '../edit/EditList'
import { EditField, EditToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { BRANCH_LABEL, formatDay } from '../labels'
import { Icon, type IconName } from '../shell/Icon'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Empty, Pill, type Tone } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'
import { Titled } from '../ui/Help'

const PARAM_KEYS = [
  'error',
  'pull',
  'imported',
  'published',
  'unpublished',
  'refreshed',
  'deleted',
  'reel',
  'preview',
  'platform',
  'from',
  'to',
  'find',
] as const

const TABS = [
  { id: 'hero', label: 'الواجهة' },
  { id: 'counters', label: 'العدادات' },
  { id: 'specialties', label: 'التخصصات' },
  { id: 'reels', label: 'الريلز' },
  { id: 'results', label: 'النتائج' },
  { id: 'doctor', label: 'عن الدكتور' },
  { id: 'footer', label: 'الفوتر' },
  { id: 'articles', label: 'المقالات' },
  { id: 'sections', label: 'أقسام وصفحات' },
] as const

type TabId = (typeof TABS)[number]['id']

type Params = Partial<Record<(typeof PARAM_KEYS)[number], string>>

type Context = { req: PayloadRequest; admin: string; home: Home; site: SiteSetting; today: string; params: Params }

const REEL_SOURCE: Record<string, string> = { upload: 'رفع مباشر', ...PLATFORM_NAME }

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
    <Card title="الواجهة" help="أول ما يراه الزائر عند فتح الموقع.">
      <div className="gz-fields">
        <EditField slug="home" path="hero.eyebrow" label="السطر الصغير فوق العنوان" value={home.hero?.eyebrow} />
        <EditField slug="home" path="hero.title" label="العنوان" value={home.hero?.title} hint="يظهر كلمةً كلمة بتأثير ضبابي." />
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
          <small>صور العيادة الفعلية فقط، وتُراجع قبل الرفع</small>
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
    <Card title="العدادات" help="استخدم أرقامًا موثقة فقط، وأخفِ أي رقم غير مؤكد.">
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
        help="هذا الترتيب هو ترتيب العجلة على الموقع، وتُدار العمليات من داخل كل تخصص."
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
        <EditToggle slug="home" path="dial.sound" label="صوت التكة" help="يعمل بعد أول تفاعل من الزائر مع الصفحة." checked={home.dial?.sound} />
        <EditToggle slug="home" path="dial.haptics" label="الاهتزاز على الموبايل" checked={home.dial?.haptics} />
      </Card>
    </>
  )
}

const REEL_ERROR: Record<string, string> = {
  link: 'الرابط لازم يكون من فيسبوك أو إنستجرام أو تيك توك أو يوتيوب',
  pick: 'اختار ريل واحد على الأقل (لحد 20 مرة واحدة)',
  place: 'اختار قسم واحد على الأقل تنشر فيه',
  meta: 'فيسبوك ما ردش. جرّب تاني أو راجع توكن الصفحة في التكاملات.',
}

const PAGE_REELS_PROBLEM = {
  missing: 'حط توكن صفحة فيسبوك في التكاملات عشان نسحب الريلز.',
  rejected: 'فيسبوك رفض توكن الصفحة. اعمل توكن جديد وحطه في التكاملات.',
  unreachable: 'فيسبوك مش بيرد دلوقتي. جرّب كمان دقيقة.',
} as const

const VIEWS_PERMISSION: Record<SocialReel['platform'], string> = {
  facebook: 'read_insights',
  instagram: 'instagram_manage_insights',
}

const postedOn = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Cairo' })
const viewCount = new Intl.NumberFormat('ar-EG-u-nu-latn', { notation: 'compact', maximumFractionDigits: 1 })

function coverProxy(thumbnail: string | null): string | null {
  return thumbnail ? `/api/reel-cover?u=${encodeURIComponent(thumbnail)}` : null
}

const pageReelsOnce = cache(loadPageReels)

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

function reelFilterOf(params: Params): ReelFilter {
  return {
    platform: params.platform === 'facebook' || params.platform === 'instagram' ? params.platform : undefined,
    from: params.from && ISO_DAY.test(params.from) ? params.from : undefined,
    to: params.to && ISO_DAY.test(params.to) ? params.to : undefined,
    query: params.find?.slice(0, 80),
  }
}

async function PageReels({ req, admin, params }: Pick<Context, 'req' | 'admin' | 'params'>) {
  const page = await pageReelsOnce(req.payload)
  if (page.state !== 'ok') {
    return (
      <Empty title={PAGE_REELS_PROBLEM[page.state]}>
        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/integrations`}>
          افتح التكاملات
        </a>
      </Empty>
    )
  }
  if (page.reels.length === 0) return <Empty title="مفيش ريلز على الصفحة أو الحساب المربوط" />
  const filter = reelFilterOf(params)
  const reels = page.reels.map((reel) => ({
    ...reel,
    day: toCairoDate(new Date(reel.publishedAt)),
    title: titleFromCaption(reel.caption, reel.platform),
  }))
  const imported = await importedLinks(
    req.payload,
    reels.map((reel) => reel.permalink),
  )
  return (
    <form action={importPageReels} className="gz-fields gz-fields--stack">
      {page.viewsDenied.length > 0 && (
        <p className="gz-alert" data-tone="info" role="note">
          عدد المشاهدات مش ظاهر لأن توكن الصفحة ناقصه صلاحية{' '}
          <bdi dir="ltr">{page.viewsDenied.map((platform) => VIEWS_PERMISSION[platform]).join(' + ')}</bdi>. اعمل توكن جديد فيه الصلاحية دي
          وحطه في التكاملات.
        </p>
      )}
      <ReelPickFilter initial={filter} total={reels.length} />
      <SelectAll name="key" label="علّم على اللي ظاهرين" />
      <div className="gz-reel-pick">
        {reels.map((reel) => {
          const done = imported.has(reel.permalink)
          const cover = coverProxy(reel.thumbnail)
          return (
            <label
              key={reel.key}
              className="gz-reel-pick__item"
              data-reel=""
              data-platform={reel.platform}
              data-day={reel.day}
              data-text={reel.caption}
              hidden={!matchesReelFilter({ platform: reel.platform, day: reel.day, text: reel.caption }, filter)}
            >
              <span className="gz-reel-pick__cover">{cover ? <img src={cover} alt="" loading="lazy" /> : null}</span>
              <input type="checkbox" name="key" value={reel.key} className="gz-check" disabled={done} aria-label={reel.title} />
              <p dir="rtl">{reel.title}</p>
              <small dir="rtl">
                <bdi>{PLATFORM_NAME[reel.platform]}</bdi> · <bdi>{postedOn.format(new Date(reel.publishedAt))}</bdi>
                {reel.views !== null && (
                  <>
                    {' · '}
                    <bdi>{viewCount.format(reel.views)} مشاهدة</bdi>
                  </>
                )}
                {done && ' · موجود'}
              </small>
              <a href={`?tab=reels&pull=1&preview=${encodeURIComponent(reel.key)}`} data-preview={reel.key}>
                معاينة
              </a>
            </label>
          )
        })}
      </div>
      <label className="gz-toggle-row">
        <span>
          <Titled help="بالتأكيد تقرّ بأن الأغلفة من العيادة وتلتزم بمعايير الصور: لا أجساد مكشوفة ولا شعر نساء مكشوف. يُعرض الفيديو من فيسبوك مباشرة ولا يُحفظ على الخادم.">
            <b>استخدام الغلاف من المنصة</b>
          </Titled>
        </span>
        <input type="checkbox" name="mediaConfirmed" defaultChecked className="gz-check" />
      </label>
      <button type="submit" className="gz-btn gz-btn--book gz-btn--sm">
        <Icon name="plus" />
        ضيف المختار كمسودة
      </button>
    </form>
  )
}

function placementLabel(placements: Reel['placements']): string {
  const shown: ReelPlacement[] = placements?.length ? placements : ['videos']
  return shown.map((value) => REEL_PLACEMENT_LABEL[value]).join(' + ')
}

function reelNotice(params: Params): string | null {
  const count = (value: string | undefined) => (value && /^\d{1,3}$/.test(value) ? Number(value) : null)
  const imported = count(params.imported)
  const published = count(params.published)
  const unpublished = count(params.unpublished)
  if (imported !== null) return imported > 0 ? `اتضاف ${imported} ريل كمسودة. علّم عليهم وانشرهم مرة واحدة.` : 'الريلز دي كانت موجودة قبل كده.'
  if (published !== null) return `اتنشر ${published} ريل على الموقع.`
  const refreshed = count(params.refreshed)
  if (refreshed !== null) return refreshed > 0 ? `${refreshed} ريل بقوا بيشتغلوا على الموقع من فيسبوك.` : 'مالقيتش الريلز دي على الصفحة.'
  if (unpublished !== null) return `${unpublished} ريل رجعوا مسودة ومش ظاهرين على الموقع.`
  const deleted = count(params.deleted)
  if (deleted !== null) return `اتمسح ${deleted} ريل.`
  return null
}

async function Reels({ req, admin, params }: Context) {
  const { docs } = await req.payload.find({ collection: 'reels', sort: '_order', limit: 50, depth: 1, draft: true, req })
  const error = params.error ? REEL_ERROR[params.error] : undefined
  const notice = reelNotice(params)
  const drafts = docs.filter((doc) => doc._status !== 'published').length
  return (
    <>
      {notice && (
        <p className="gz-alert" data-tone="ok" role="status">
          <Icon name="check" />
          <span>{notice}</span>
        </p>
      )}
      {error && (
        <p className="gz-alert" data-tone="danger" role="alert">
          <Icon name="alert" />
          <span>{error}</span>
        </p>
      )}
      <Card
        title="الريلز"
        help="فيديوهات بمقاس 9:16. زر الحجز أسفل كل ريل يحجز العملية المرتبطة به، و«معاينة» تعرضه كما يظهر على الهاتف."
        action={<NewButton href={`${admin}/collections/reels/create`} label="ريل جديد" />}
      >
        {docs.length === 0 ? (
          <Empty title="لسه مفيش ريلز">اسحبهم من الصفحة أو الصق رابط فيسبوك أو إنستجرام أو تيك توك أو يوتيوب.</Empty>
        ) : (
          <form action={setReelsStatus} className="gz-fields gz-fields--stack">
            <div className="gz-bulk-bar">
              <SelectAll name="id" label={drafts > 0 ? `علّم على الكل · ${drafts} مسودة` : 'علّم على الكل'} />
              <fieldset className="gz-bulk-bar__place">
                <legend>انشره في</legend>
                {REEL_PLACEMENTS.map((placement) => (
                  <label key={placement} className="gz-chip">
                    <input type="checkbox" name="placement" value={placement} defaultChecked={placement === 'videos'} />
                    {REEL_PLACEMENT_LABEL[placement]}
                  </label>
                ))}
              </fieldset>
              <button type="submit" name="intent" value="publish" className="gz-btn gz-btn--book gz-btn--sm">
                <Icon name="check" />
                انشر المختار
              </button>
              <button type="submit" name="intent" value="draft" className="gz-btn gz-btn--ghost gz-btn--sm">
                رجّعه مسودة
              </button>
              <button type="submit" formAction={pullReelMedia} className="gz-btn gz-btn--ghost gz-btn--sm">
                <Icon name="play" />
                شغّله على الموقع
              </button>
              <ConfirmButton formAction={deleteReels} confirmLabel="متأكد؟ دوس تاني للحذف" className="gz-btn gz-btn--danger gz-btn--sm">
                <Icon name="x" />
                احذف المختار
              </ConfirmButton>
            </div>
            <div className="gz-item-list">
              {docs.map((doc) => (
                <div key={doc.id} className="gz-item">
                  <input type="checkbox" name="id" value={doc.id} className="gz-check" aria-label={doc.title} />
                  <Thumb media={doc.cover} icon="play" tall />
                  <a className="gz-grow gz-item__link" href={`${admin}/collections/reels/${doc.id}`}>
                    <b>{doc.title}</b>
                    <small>
                      {[REEL_SOURCE[doc.source ?? ''] ?? doc.source, titleOf(doc.procedure, 'title'), placementLabel(doc.placements)]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </a>
                  <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`?tab=reels&reel=${doc.id}`}>
                    <Icon name="eye" />
                    معاينة
                  </a>
                  <PublishState status={doc._status} />
                </div>
              ))}
            </div>
          </form>
        )}
      </Card>
      <Card
        title="اسحب من صفحة فيسبوك وإنستجرام"
        help="جميع ريلز الصفحة بأغلفتها. اختر ما تريد إضافته إلى الموقع."
        action={
          params.pull ? undefined : (
            <a className="gz-btn gz-btn--ghost gz-btn--sm" href="?tab=reels&pull=1">
              <Icon name="download" />
              اسحب الريلز
            </a>
          )
        }
      >
        {params.pull ? (
          <PageReels req={req} admin={admin} params={params} />
        ) : (
          <p className="gz-muted">بيجيب آخر ريلز من الصفحة والحساب المربوط بيها، وتختار منهم اللي يدخل الموقع كمسودة.</p>
        )}
      </Card>
      <Card title="ضيف ريل برابط">
        <form action={addReelFromLink} className="gz-fields gz-fields--stack">
          <label className="gz-field">
            <span>
              <Titled help="يُنشأ ريل كمسودة بالعنوان والغلاف من المنصة، ثم تحدد العملية المرتبطة به.">رابط من فيسبوك أو إنستجرام أو تيك توك أو يوتيوب</Titled>
            </span>
            <input name="url" type="url" dir="ltr" required placeholder="https://www.facebook.com/reel/…" />
          </label>
          <label className="gz-toggle-row">
            <span>
              <Titled help="بالتأكيد تقرّ بأن الغلاف من العيادة ويلتزم بمعايير الصور: لا أجساد مكشوفة ولا شعر نساء مكشوف.">
                <b>استخدام الغلاف من المنصة</b>
              </Titled>
            </span>
            <input type="checkbox" name="mediaConfirmed" defaultChecked className="gz-check" />
          </label>
          <button type="submit" className="gz-btn gz-btn--ghost gz-btn--sm">
            <Icon name="plus" />
            ضيف الريل
          </button>
        </form>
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
        help="لا تُنشر أي صورة دون موافقة سارية من المريض، وتُحذف تلقائيًا عند انتهاء الموافقة."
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
      <Card title="بوابة الموافقة على الموقع" help="النص الذي يظهر للزائر قبل عرض الصور.">
        <EditField slug="home" path="resultsGateText" kind="area" label="نص البوابة" value={home.resultsGateText} />
        <div className="gz-toggle-row">
          <span>
            <Titled help="إعداد ثابت لا يمكن إيقافه.">
              <b>تمويه الصور حتى موافقة الزائر</b>
            </Titled>
          </span>
          <Pill tone="ok">دايماً شغال</Pill>
        </div>
        <div className="gz-toggle-row">
          <span>
            <Titled help="تُحذف بيانات الموقع الجغرافي والكاميرا من كل صورة عند رفعها.">
              <b>حذف بيانات الموقع من الصور</b>
            </Titled>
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
        <EditField slug="site-settings" path="slogan" label="الشعار" value={site.slogan} hint="يظهر بخط Bodoni المائل." dir="ltr" />
      </div>
    </Card>
  )
}

async function Articles({ req, admin }: Context) {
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

async function Sections({ req, admin, home }: Context) {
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
      <Card title="الصفحات" help="لكل صفحة رابط مستقل، وتتكوّن من الأقسام التي تختارها." action={<NewButton href={`${admin}/collections/pages/create`} label="صفحة جديدة" />}>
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
