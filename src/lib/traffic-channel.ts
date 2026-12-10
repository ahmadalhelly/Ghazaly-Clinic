import type { AdClick, Channel } from '@/domain/visit'

export type EntrySignals = {
  referrer?: string
  utmSource?: string
  utmMedium?: string
  click?: AdClick
}

const SEARCH = /(^|\.)(google|bing|yahoo|duckduckgo|yandex|ecosia|baidu)\./
const SOCIAL = /(^|\.)(facebook|fb|instagram|tiktok|youtube|youtu|twitter|x|t|linkedin|snapchat|pinterest|threads|messenger)\.(com|be|co|net)$/
const WHATSAPP = /(^|\.)(whatsapp\.(com|net)|wa\.me)$/
const MAIL = /(^|\.)(mail\.google|outlook\.live|mail\.yahoo)\.com$/

const PAID = new Set(['cpc', 'ppc', 'paid', 'paidsocial', 'paid_social', 'paid-social', 'ads', 'ad', 'display', 'cpm'])
const META_SOURCES = new Set(['facebook', 'fb', 'instagram', 'ig', 'meta', 'messenger'])
const SOCIAL_SOURCES = new Set([...META_SOURCES, 'tiktok', 'youtube', 'twitter', 'x', 'linkedin', 'snapchat', 'social'])
const SEARCH_SOURCES = new Set(['google', 'bing', 'yahoo', 'duckduckgo'])

export function referrerHost(referrer: string | undefined): string | null {
  if (!referrer) return null
  try {
    return new URL(referrer).hostname.toLowerCase().replace(/^www\./, '').slice(0, 120)
  } catch {
    return null
  }
}

function fromCampaign(source: string, medium: string): Channel {
  const paid = PAID.has(medium)
  if (medium === 'email' || source === 'email' || source === 'newsletter') return 'email'
  if (source === 'whatsapp' || source === 'wa') return 'whatsapp'
  if (source === 'tiktok' && paid) return 'tiktokAds'
  if (META_SOURCES.has(source)) return paid ? 'metaAds' : 'social'
  if (SEARCH_SOURCES.has(source)) return paid ? (source === 'google' ? 'googleAds' : 'referral') : 'organicSearch'
  if (SOCIAL_SOURCES.has(source) || medium === 'social') return 'social'
  return 'referral'
}

// Returns null for a click from one page of the site to another: only the visit's entry carries a channel.
export function classifyChannel(signals: EntrySignals, siteHost: string): Channel | null {
  if (signals.click === 'google') return 'googleAds'
  if (signals.click === 'tiktok') return 'tiktokAds'

  const source = signals.utmSource?.trim().toLowerCase() ?? ''
  const medium = signals.utmMedium?.trim().toLowerCase() ?? ''
  if (source) return fromCampaign(source, medium)
  // Meta adds fbclid to organic shares as well as to ads, so on its own it only proves the visit came from Meta.
  if (signals.click === 'meta') return 'social'

  const host = referrerHost(signals.referrer)
  if (!host) return 'direct'
  if (host === siteHost.replace(/^www\./, '')) return null
  if (SEARCH.test(host)) return 'organicSearch'
  if (WHATSAPP.test(host)) return 'whatsapp'
  if (SOCIAL.test(host)) return 'social'
  if (MAIL.test(host)) return 'email'
  return 'referral'
}
