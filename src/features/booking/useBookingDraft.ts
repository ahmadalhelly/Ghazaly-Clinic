'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type { BranchId } from '@/domain/branch'

import { EGYPTIAN_MOBILE, toLocalMobile } from './booking-schema'

type Fields = { phone: string; name: string; branch?: BranchId; procedure: string }

const SEND_AFTER_MS = 1_200

function readUtm(): { utmSource?: string; utmCampaign?: string } {
  const params = new URLSearchParams(window.location.search)
  const pick = (key: string, max: number) => params.get(key)?.slice(0, max) || undefined
  return { utmSource: pick('utm_source', 80), utmCampaign: pick('utm_campaign', 120) }
}

// Once a valid number is typed, the unfinished booking is saved so Noor can follow up
// if the visitor leaves; the same key later marks it booked.
export function useBookingDraft() {
  const [key, setKey] = useState(() => crypto.randomUUID())
  const [utm, setUtm] = useState<{ utmSource?: string; utmCampaign?: string }>({})
  const timer = useRef<number>(0)
  const lastSent = useRef('')

  useEffect(() => setUtm(readUtm()), [])

  const track = useCallback(
    (fields: Fields) => {
      window.clearTimeout(timer.current)
      const local = toLocalMobile(fields.phone)
      if (!EGYPTIAN_MOBILE.test(local)) return
      const body = JSON.stringify({
        draftKey: key,
        phone: `+2${local}`,
        patientName: fields.name.trim().slice(0, 80) || undefined,
        branch: fields.branch,
        procedure: fields.procedure || undefined,
        ...utm,
      })
      if (body === lastSent.current) return
      timer.current = window.setTimeout(() => {
        lastSent.current = body
        void fetch('/api/public/booking-drafts', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(
          () => undefined,
        )
      }, SEND_AFTER_MS)
    },
    [key, utm],
  )

  const reset = useCallback(() => {
    window.clearTimeout(timer.current)
    lastSent.current = ''
    setKey(crypto.randomUUID())
  }, [])

  return useMemo(() => ({ key, utm, track, reset }), [key, utm, track, reset])
}
