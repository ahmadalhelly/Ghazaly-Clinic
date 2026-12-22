import { REEL_PLACEMENT_LABEL, REEL_PLACEMENTS, type ReelPlacement } from '@/domain/reel'
import type { Reel } from '@/payload-types'

import { addReelFromLink, deleteReels, pullReelMedia, setReelsStatus } from '../../actions/content'
import { ConfirmButton } from '../../components/ConfirmButton'
import { ReelPublish } from '../../components/ReelPublish'
import { ReelViews, ReelViewsScope } from '../../components/ReelViews'
import { SelectAll } from '../../components/SelectAll'
import { Icon } from '../../shell/Icon'
import { Card } from '../../ui/Card'
import { Empty } from '../../ui/Status'
import { Titled } from '../../ui/Help'
import { PageReels } from './PageReels'
import { type Context, NewButton, type Params, PublishState, REEL_SOURCE, Thumb, titleOf } from './parts'

const REEL_ERROR: Record<string, string> = {
  link: 'الرابط لازم يكون من فيسبوك أو إنستجرام أو تيك توك أو يوتيوب',
  pick: 'اختار ريل واحد على الأقل (لحد 20 مرة واحدة)',
  place: 'اختار قسم واحد على الأقل تنشر فيه',
  when: 'اختار يوم وساعة لسه ما جوش',
  meta: 'فيسبوك ما ردش. جرّب تاني أو راجع توكن الصفحة في التكاملات.',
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
  const scheduled = count(params.scheduled)
  if (scheduled !== null) return `تمام، ${scheduled} ريل مستني ميعاده وهيظهر على الموقع لوحده.`
  const refreshed = count(params.refreshed)
  if (refreshed !== null) return refreshed > 0 ? `${refreshed} ريل بقوا بيشتغلوا على الموقع من فيسبوك.` : 'مالقيتش الريلز دي على الصفحة.'
  if (unpublished !== null) return `${unpublished} ريل رجعوا مسودة ومش ظاهرين على الموقع.`
  const deleted = count(params.deleted)
  if (deleted !== null) return `اتمسح ${deleted} ريل.`
  return null
}

export async function Reels({ req, admin, params }: Context) {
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
              <ReelPublish />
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
            <ReelViewsScope ids={docs.filter((doc) => doc.source === 'facebook' || doc.source === 'instagram').map((doc) => doc.id)}>
              <div className="gz-item-list">
                {docs.map((doc) => (
                  <div key={doc.id} className="gz-item gz-item--reel">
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
                    <div className="gz-item__actions">
                      {(doc.source === 'facebook' || doc.source === 'instagram') && <ReelViews id={doc.id} />}
                      <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`?tab=reels&reel=${doc.id}`}>
                        <Icon name="eye" />
                        معاينة
                      </a>
                      <PublishState status={doc._status} publishAt={doc.publishAt} />
                    </div>
                  </div>
                ))}
              </div>
            </ReelViewsScope>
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
              <Titled help="يُنشأ ريل كمسودة بالعنوان والغلاف من المنصة، ثم تحدد العملية المرتبطة به.">
                رابط من فيسبوك أو إنستجرام أو تيك توك أو يوتيوب
              </Titled>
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
