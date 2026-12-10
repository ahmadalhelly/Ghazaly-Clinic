'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

import { entrySignals, sendVisit } from '@/lib/visit-beacon'

export function VisitTracker() {
  const pathname = usePathname()
  const last = useRef<string | null>(null)

  useEffect(() => {
    if (last.current === pathname) return
    const entry = last.current === null
    last.current = pathname
    sendVisit({ kind: 'page', path: pathname, ...(entry && { entry, ...entrySignals() }) })
  }, [pathname])

  return null
}
