import type { Payload } from 'payload'

import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

// One webhook on n8n receives every site event and routes it (WhatsApp via Evolution API, Telegram, Notion).
// Keeping the event names here is what lets the n8n side stay a simple switch.
export type SiteEvent =
  | {
      name: 'booking.requested'
      branch: string
      branchName: string
      date: string
      dateLabel: string
      hours: string
      patientName: string
      phone: string
      procedure: string
      utmSource: string
      utmCampaign: string
      trafficChannel: string
      landingPage: string
    }
  | { name: 'booking.statusChanged'; bookingId: string; status: string; phone: string; patientName: string; template: string }
  | { name: 'bookingDraft.recover'; draftId: string; phone: string; patientName: string; startedAt: string; message: string }
  | { name: 'caseStudy.consentRequested'; caseStudyId: string; phone: string; link: string }
  | { name: 'team.alert'; text: string }
  | { name: 'staff.achievement'; phone: string; text: string }
  | { name: 'ping' }

type Webhook = { base: string; secret: string }

const MIN_SECRET_LENGTH = 16

export async function resolveWebhook(payload: Payload): Promise<Webhook | null> {
  const env = getEnv()
  const integrations = await payload.findGlobal({ slug: 'integrations', depth: 0, overrideAccess: true, context: { revealSecrets: true } })
  const base = (integrations.n8nWebhookBase?.trim() || env.N8N_WEBHOOK_BASE || '').replace(/\/+$/, '')
  const secret = integrations.n8nWebhookSecret?.trim() || env.N8N_WEBHOOK_SECRET || ''
  if (!base.startsWith('https://') || secret.length < MIN_SECRET_LENGTH) return null
  return { base, secret }
}

export async function sendSiteEvent(payload: Payload, event: SiteEvent, idempotencyKey: string): Promise<boolean> {
  const webhook = await resolveWebhook(payload)
  if (!webhook) {
    logger.warn('n8n webhook not configured', { event: event.name })
    return false
  }
  try {
    const response = await fetch(`${webhook.base}/site-events`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-site-secret': webhook.secret,
        'idempotency-key': idempotencyKey,
      },
      body: JSON.stringify(event),
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) logger.warn('n8n rejected site event', { event: event.name, status: response.status })
    return response.ok
  } catch (error) {
    logger.error('n8n unreachable', { event: event.name, error: String(error) })
    return false
  }
}

export async function pingWebhook(payload: Payload): Promise<'ok' | 'missing' | 'rejected' | 'unreachable'> {
  const webhook = await resolveWebhook(payload)
  if (!webhook) return 'missing'
  try {
    const response = await fetch(`${webhook.base}/site-events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-site-secret': webhook.secret },
      body: JSON.stringify({ name: 'ping' } satisfies SiteEvent),
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    })
    if (response.ok) return 'ok'
    return response.status >= 500 ? 'unreachable' : 'rejected'
  } catch {
    return 'unreachable'
  }
}
