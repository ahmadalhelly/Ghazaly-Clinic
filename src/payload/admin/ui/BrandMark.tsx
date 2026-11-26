import type { CSSProperties } from 'react'

import { BRAND_MARKS, type BrandName } from './brand-marks'

export function BrandMark({ brand, label }: { brand: BrandName; label: string }) {
  const { color, path } = BRAND_MARKS[brand]
  return (
    <span
      className="gz-int-logo"
      data-brand={color ? '' : 'mono'}
      style={color ? ({ '--brand': color } as CSSProperties) : undefined}
      role="img"
      aria-label={label}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={path} />
      </svg>
    </span>
  )
}
