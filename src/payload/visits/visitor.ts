import { createHash, randomBytes } from 'node:crypto'

import type { Device } from '@/domain/visit'
import { toCairoDate } from '@/lib/dates'

let salt: { day: string; value: Buffer } | null = null

// The salt lives only in memory and changes every Cairo day, so a stored hash can't be traced back
// to an address or linked to the same person on another day.
export function visitorKey(ip: string, userAgent: string, now = new Date()): string {
  const day = toCairoDate(now)
  if (salt?.day !== day) salt = { day, value: randomBytes(32) }
  return createHash('sha256').update(salt.value).update(ip).update('\0').update(userAgent).digest('hex').slice(0, 32)
}

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|embedly|monitor|curl|wget|python|axios|node-fetch/i

export const isBot = (userAgent: string) => !userAgent || BOT.test(userAgent)

export function deviceOf(userAgent: string): Device {
  if (/ipad|tablet|kindle|silk/i.test(userAgent) || (/android/i.test(userAgent) && !/mobile/i.test(userAgent))) return 'tablet'
  return /mobi|iphone|ipod|android/i.test(userAgent) ? 'mobile' : 'desktop'
}

export function declinesTracking(headers: Headers): boolean {
  return headers.get('dnt') === '1' || headers.get('sec-gpc') === '1'
}
