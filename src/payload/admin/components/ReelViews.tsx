'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

import type { ReelViewCounts } from '@/features/reels/reel-views'

import { loadReelViews } from '../actions/content'

const ViewsContext = createContext<ReelViewCounts | null>(null)

const compact = new Intl.NumberFormat('ar-EG-u-nu-latn', { notation: 'compact', maximumFractionDigits: 1 })

// One request for the whole list once the page is on screen, so opening the reels tab never waits on Meta.
export function ReelViewsScope({ ids, children }: { ids: number[]; children: ReactNode }) {
  const [counts, setCounts] = useState<ReelViewCounts | null>(null)
  const key = ids.join(',')

  useEffect(() => {
    if (!key) return
    let active = true
    loadReelViews(key.split(',').map(Number))
      .then((result) => active && setCounts(result))
      .catch(() => active && setCounts({ views: {}, problem: 'تعذّر تحميل المشاهدات دلوقتي.' }))
    return () => {
      active = false
    }
  }, [key])

  return (
    <ViewsContext.Provider value={counts}>
      {counts?.problem && (
        <p className="gz-alert" data-tone="info" role="note">
          {counts.problem}
        </p>
      )}
      {children}
    </ViewsContext.Provider>
  )
}

export function ReelViews({ id }: { id: number }) {
  const counts = useContext(ViewsContext)
  const views = counts?.views[id]
  if (views === undefined) return counts ? null : <span className="gz-views" data-loading aria-hidden="true" />
  return <span className="gz-views">{compact.format(views)} مشاهدة</span>
}
