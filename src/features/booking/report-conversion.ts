import type { Payload } from 'payload'

import { logger } from '@/lib/logger'
import { getEnv } from '@/lib/env'
import { sendBookingConversion } from '@/lib/social/meta-conversions'

type Visitor = { eventId: string; ip: string; userAgent: string; click?: string }

// The browser reports the same booking with the same id, and Meta counts the pair once.
export async function reportConversion(payload: Payload, visitor: Visitor): Promise<void> {
  try {
    const [marketing, integrations] = await Promise.all([
      payload.findGlobal({ slug: 'marketing', depth: 0, overrideAccess: true }),
      payload.findGlobal({ slug: 'integrations', depth: 0, overrideAccess: true, context: { revealSecrets: true } }),
    ])
    const pixelId = marketing.metaPixelId?.trim()
    const token = integrations.metaConversionsToken?.trim()
    if (!pixelId || !token || !marketing.events?.includes('Schedule')) return
    await sendBookingConversion({ pixelId, token, siteUrl: getEnv().SITE_URL, now: Date.now(), ...visitor })
  } catch (error) {
    logger.warn('booking conversion not reported', { error: String(error) })
  }
}
