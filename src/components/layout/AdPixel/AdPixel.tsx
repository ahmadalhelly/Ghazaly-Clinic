'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

import type { AdEvent } from '@/domain/ad-event'
import { rememberAdClick, sendAdEvent, startAdPixel, stopAdPixel } from '@/lib/ad-pixel'

const PROCEDURE_PAGE = /^\/procedures\/[^/]+$/

type Props = { pixelId: string; events: AdEvent[] }

// Elements with data-ad-lead count as a lead when pressed, so server-rendered sections need no client code.
export function AdPixel({ pixelId, events }: Props) {
  const pathname = usePathname()
  const last = useRef<string | null>(null)

  useEffect(() => {
    startAdPixel({ pixelId, events })
    rememberAdClick()
    return stopAdPixel
  }, [pixelId, events])

  useEffect(() => {
    if (last.current === pathname) return
    last.current = pathname
    sendAdEvent('PageView')
    if (PROCEDURE_PAGE.test(pathname)) sendAdEvent('ViewContent')
    if (pathname === '/booking') sendAdEvent('InitiateCheckout')
  }, [pathname])

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null
      if (target?.closest('a[href^="https://wa.me/"]')) sendAdEvent('Contact')
      if (target?.closest('[data-ad-lead]')) sendAdEvent('Lead')
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  return null
}
