'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

// Re-reads the page while the server works through an update, so the result shows up without a manual reload.
export function AutoRefresh({ everyMs = 5_000 }: { everyMs?: number }) {
  const router = useRouter()
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), everyMs)
    return () => clearInterval(timer)
  }, [router, everyMs])
  return null
}
