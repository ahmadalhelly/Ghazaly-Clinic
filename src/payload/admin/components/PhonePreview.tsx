'use client'

import { useStagedValue } from '../edit/EditScope'

type Counter = { id?: string | null; value?: unknown; suffix?: unknown; label?: unknown; visible?: unknown }

type Props = {
  hero: { eyebrow?: string | null; title?: string | null; text?: string | null; primaryCta?: string | null }
  counters: Counter[]
  reels: string[]
}

const text = (value: unknown) => (typeof value === 'string' ? value : '')

export function PhonePreview({ hero, counters, reels }: Props) {
  const eyebrow = text(useStagedValue('home', 'hero.eyebrow', hero.eyebrow))
  const title = text(useStagedValue('home', 'hero.title', hero.title))
  const body = text(useStagedValue('home', 'hero.text', hero.text))
  const cta = text(useStagedValue('home', 'hero.primaryCta', hero.primaryCta)) || 'احجز كشف'
  const liveCounters = useStagedValue('home', 'counters', counters)
  const tiles = (Array.isArray(liveCounters) ? (liveCounters as Counter[]) : []).filter((counter) => counter.visible !== false).slice(0, 4)

  return (
    <aside className="gz-phone" aria-label="معاينة">
      <div className="gz-phone__screen">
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
        <div className="gz-pv-rail">
          {reels.map((reel) => (
            <div key={reel} className="gz-pv-reel">
              {reel}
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
        <span>معاينة حية · موبايل</span>
        <span>المسودة</span>
      </div>
    </aside>
  )
}
