import { cache } from 'react'

import { importedLinks, loadPageReels, titleFromCaption } from '@/features/reels/import-reels'
import { matchesReelFilter, type ReelFilter } from '@/features/reels/reel-filter'
import { toCairoDate } from '@/lib/dates'
import type { SocialReel, ViewsProblem } from '@/lib/social/meta'
import { PLATFORM_NAME } from '@/lib/social/platforms'

import { importPageReels } from '../../actions/content'
import { ReelPickFilter } from '../../components/ReelPickFilter'
import { SelectAll } from '../../components/SelectAll'
import { Icon } from '../../shell/Icon'
import { Empty } from '../../ui/Status'
import { Titled } from '../../ui/Help'
import { type Context, type Params } from './parts'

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

export function coverProxy(thumbnail: string | null): string | null {
  return thumbnail ? `/api/reel-cover?u=${encodeURIComponent(thumbnail)}` : null
}

export const pageReelsOnce = cache(loadPageReels)

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

function reelFilterOf(params: Params): ReelFilter {
  return {
    platform: params.platform === 'facebook' || params.platform === 'instagram' ? params.platform : undefined,
    from: params.from && ISO_DAY.test(params.from) ? params.from : undefined,
    to: params.to && ISO_DAY.test(params.to) ? params.to : undefined,
    query: params.find?.slice(0, 80),
  }
}

export function ViewsNotice({ problems }: { problems: ViewsProblem[] }) {
  if (problems.length === 0) return null
  const denied = problems.filter((problem) => problem.missingPermission)
  const failed = problems.filter((problem) => !problem.missingPermission)
  return (
    <p className="gz-alert" data-tone="info" role="note">
      {denied.length > 0 && (
        <span>
          عدد المشاهدات مش ظاهر لأن توكن الصفحة ناقصه صلاحية{' '}
          <bdi dir="ltr">{denied.map((problem) => VIEWS_PERMISSION[problem.platform]).join(' + ')}</bdi>. اعمل توكن جديد فيه الصلاحية دي وحطه في
          التكاملات.
        </span>
      )}
      {failed.map((problem) => (
        <span key={problem.platform}>
          {PLATFORM_NAME[problem.platform]} ما رجّعش المشاهدات
          {problem.reason && (
            <>
              : <bdi dir="ltr">{problem.reason}</bdi>
            </>
          )}
        </span>
      ))}
    </p>
  )
}

export async function PageReels({ req, admin, params }: Pick<Context, 'req' | 'admin' | 'params'>) {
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
      <ViewsNotice problems={page.viewsProblems} />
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
