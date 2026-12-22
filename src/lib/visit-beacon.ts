import type { AdClick, VisitKind } from '@/domain/visit'

export type VisitBeacon = {
  kind: VisitKind
  path: string
  entry?: boolean
  referrer?: string
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  click?: AdClick
  specialty?: number
}

const CLICK_PARAMS: Record<string, AdClick> = { gclid: 'google', gbraid: 'google', wbraid: 'google', fbclid: 'meta', ttclid: 'tiktok' }

export function optedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
  return nav.doNotTrack === '1' || nav.globalPrivacyControl === true
}

export function entrySignals(): Pick<VisitBeacon, 'referrer' | 'utmSource' | 'utmMedium' | 'utmCampaign' | 'click'> {
  const params = new URLSearchParams(window.location.search)
  const read = (name: string) => params.get(name)?.slice(0, 120) || undefined
  const click = Object.keys(CLICK_PARAMS).find((name) => params.has(name))
  return {
    referrer: document.referrer.slice(0, 500) || undefined,
    utmSource: read('utm_source'),
    utmMedium: read('utm_medium'),
    utmCampaign: read('utm_campaign'),
    click: click ? CLICK_PARAMS[click] : undefined,
  }
}

// No cookie or storage: the server counts a visitor by a daily-salted hash it never keeps the inputs of.
export function sendVisit(beacon: Omit<VisitBeacon, 'path'> & { path?: string }): void {
  if (optedOut()) return
  const body = JSON.stringify({ path: window.location.pathname, ...beacon })
  fetch('/api/public/track', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body }).catch(() => undefined)
}
