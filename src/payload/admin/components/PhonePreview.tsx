'use client'

import { useStagedValue } from '../edit/EditScope'

type Counter = { id?: string | null; value?: unknown; suffix?: unknown; label?: unknown; visible?: unknown }

export type PreviewReel = { id: string; title: string; tag: string; cover: string | null; draft: boolean; waiting?: boolean }

type Props = {
  hero: { eyebrow?: string | null; title?: string | null; text?: string | null; primaryCta?: string | null }
  counters: Counter[]
  reels: PreviewReel[]
  focus?: PreviewReel | null
}

const text = (value: unknown) => (typeof value === 'string' ? value : '')

function coverStyle(cover: string | null) {
  return cover ? { backgroundImage: `url("${encodeURI(cover)}")` } : undefined
}

function FocusedReel({ reel }: { reel: PreviewReel }) {
  return (
    <div className="gz-pv-focus">
      <div className="gz-pv-focus__card" style={coverStyle(reel.cover)}>
        <span className="gz-pv-focus__tag">{reel.tag}</span>
        <span className="gz-pv-focus__play" aria-hidden />
        <div className="gz-pv-focus__foot">
          <b>{reel.title}</b>
          <span className="gz-btn gz-btn--book gz-btn--sm">احجز</span>
        </div>
      </div>
      {reel.draft && <small>مسودة · غير ظاهرة على الموقع</small>}
      {!reel.draft && reel.waiting && <small>مجدول · لسه ما ظهرش على الموقع</small>}
    </div>
  )
}

export function PhonePreview({ hero, counters, reels, focus }: Props) {
  const eyebrow = text(useStagedValue('home', 'hero.eyebrow', hero.eyebrow))
  const title = text(useStagedValue('home', 'hero.title', hero.title))
  const body = text(useStagedValue('home', 'hero.text', hero.text))
  const cta = text(useStagedValue('home', 'hero.primaryCta', hero.primaryCta)) || 'احجز كشف'
  const liveCounters = useStagedValue('home', 'counters', counters)
  const tiles = (Array.isArray(liveCounters) ? (liveCounters as Counter[]) : []).filter((counter) => counter.visible !== false).slice(0, 4)

  return (
    <aside className="gz-phone" aria-label="معاينة">
      <div className="gz-phone__screen">
        {focus ? (
          <FocusedReel reel={focus} />
        ) : (
          <>
            <div className="gz-pv-hero">
              <small>{eyebrow}</small>
              <h3>{title}</h3>
              <p>{body}</p>
              <span className="gz-btn gz-btn--book">{cta}</span>
            </div>
            <div className="gz-pv-counters">
              {tiles.map((counter, index) => (
                <div key={counter.id ?? index}>
                  <b className="gz-num">
                    {text(String(counter.value ?? ''))}
                    {text(counter.suffix)}
                  </b>
                  <small>{text(counter.label)}</small>
                </div>
              ))}
            </div>
          </>
        )}
        <div className="gz-pv-rail">
          {reels.map((reel) => (
            <div
              key={reel.id}
              className="gz-pv-reel"
              style={coverStyle(reel.cover)}
              data-cover={reel.cover ? '' : undefined}
              data-draft={reel.draft || undefined}
              data-focus={reel.id === focus?.id || undefined}
            >
              <span>{reel.title}</span>
            </div>
          ))}
        </div>
        <div className="gz-pv-nav gz-glass">
          <i />
          <i />
          <span />
          <i />
          <i />
        </div>
      </div>
      <div className="gz-phone__label">
        <span>{focus ? 'معاينة الريل · موبايل' : 'معاينة حية · موبايل'}</span>
        <span>المسودة</span>
      </div>
    </aside>
  )
}
