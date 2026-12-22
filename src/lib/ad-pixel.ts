import type { AdEvent } from '@/domain/ad-event'

import { optedOut } from './visit-beacon'

type Setup = { pixelId: string; events: readonly AdEvent[] }

const CLICK_KEY = 'gz-ad-click'
const CLICK_ID = /^[\w-]{1,250}$/

let setup: Setup | null = null

export function startAdPixel(next: Setup): void {
  setup = optedOut() ? null : next
}

export function stopAdPixel(): void {
  setup = null
}

// Meta's own format for a click id: version, subdomain level, time of the click, fbclid.
export function clickIdFrom(search: string, now: number): string | null {
  const fbclid = new URLSearchParams(search).get('fbclid')
  return fbclid && CLICK_ID.test(fbclid) ? `fb.1.${now}.${fbclid}` : null
}

// Kept for this tab only, so a booking made a few pages later still belongs to its ad.
export function rememberAdClick(): void {
  if (!setup) return
  const click = clickIdFrom(window.location.search, Date.now())
  if (!click) return
  try {
    sessionStorage.setItem(CLICK_KEY, click)
  } catch {
    // Storage can be blocked; the event is still sent without the click.
  }
}

export function adClick(): string | undefined {
  if (!setup) return undefined
  try {
    return sessionStorage.getItem(CLICK_KEY) ?? undefined
  } catch {
    return undefined
  }
}

type PixelEvent = { pixelId: string; event: AdEvent | 'PageView'; eventId: string; origin: string; click?: string; now: number }

// Only the site's address is sent, never the page: a page's address can name the procedure the visitor is reading about.
export function pixelUrl({ pixelId, event, eventId, origin, click, now }: PixelEvent): string {
  const url = new URL('https://www.facebook.com/tr/')
  url.search = new URLSearchParams({
    id: pixelId,
    ev: event,
    dl: `${origin}/`,
    eid: eventId,
    ts: String(now),
    ...(click && { fbc: click }),
  }).toString()
  return url.toString()
}

// Meta's script is not loaded: it reads the page and its buttons. The same event goes out as one plain request.
export function sendAdEvent(event: AdEvent | 'PageView', eventId: string = crypto.randomUUID()): void {
  if (!setup || (event !== 'PageView' && !setup.events.includes(event))) return
  const url = pixelUrl({ pixelId: setup.pixelId, event, eventId, origin: window.location.origin, click: adClick(), now: Date.now() })
  fetch(url, { mode: 'no-cors', credentials: 'include', keepalive: true, referrerPolicy: 'origin' }).catch(() => undefined)
}
