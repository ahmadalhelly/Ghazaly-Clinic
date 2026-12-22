import type { PayloadRequest } from 'payload'

import { resolveWebhook } from '@/features/booking/n8n-client'
import { getEnv } from '@/lib/env'
import { looksLikeNotionToken } from '@/lib/notion/token'

export type Connection = 'ok' | 'warn' | 'off'

export type IntegrationStatus = {
  notion: Connection
  n8n: Connection
  google: Connection
  ga4: Connection
  meta: Connection
  tiktok: Connection
  googleBusiness: Connection
  paymob: Connection
  cloudflare: Connection
  claude: Connection
}

const filled = (value: unknown) => typeof value === 'string' && value.trim() !== ''

// Secret fields read back masked unless revealed, so presence checks never touch the real keys.
export async function loadIntegrationStatus(req: PayloadRequest): Promise<IntegrationStatus> {
  const [integrations, marketing, webhook] = await Promise.all([
    req.payload.findGlobal({ slug: 'integrations', depth: 0, overrideAccess: true, req }),
    req.payload.findGlobal({ slug: 'marketing', depth: 0, overrideAccess: true, req }),
    resolveWebhook(req.payload),
  ])
  const notion = filled(integrations.notionToken) || looksLikeNotionToken(getEnv().NOTION_TOKEN)
  const pixel = filled(marketing.metaPixelId)
  const capi = filled(integrations.metaConversionsToken)
  return {
    notion: notion ? 'ok' : 'off',
    n8n: webhook ? 'ok' : 'off',
    google: filled(integrations.googleClientId) && filled(integrations.googleClientSecret) ? 'ok' : 'off',
    // Google's and TikTok's code is not on the site yet, so a saved id is not a working connection.
    ga4: filled(marketing.ga4Id) || filled(marketing.gtmId) ? 'warn' : 'off',
    meta: pixel && capi ? 'ok' : pixel || capi ? 'warn' : 'off',
    tiktok: filled(marketing.tiktokPixelId) || filled(integrations.tiktokEventsToken) ? 'warn' : 'off',
    googleBusiness: filled(integrations.googleBusinessToken) ? 'ok' : 'off',
    paymob: filled(integrations.paymobApiKey) ? 'ok' : 'off',
    cloudflare: filled(integrations.cloudflareApiToken) ? 'ok' : 'off',
    claude: filled(integrations.anthropicApiKey) ? 'ok' : 'off',
  }
}
