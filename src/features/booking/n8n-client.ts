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
    }
  | { name: 'booking.statusChanged'; bookingId: string; status: string; phone: string; patientName: string; template: string }
  | { name: 'bookingDraft.recover'; draftId: string; phone: string; patientName: string; message: string }
  | { name: 'caseStudy.consentRequested'; caseStudyId: string; phone: string; link: string }
  | { name: 'team.alert'; text: string }

export async function sendSiteEvent(event: SiteEvent, idempotencyKey: string): Promise<boolean> {
  const { N8N_WEBHOOK_BASE, N8N_WEBHOOK_SECRET } = getEnv()
  try {
    const response = await fetch(`${N8N_WEBHOOK_BASE}/site-events`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-site-secret': N8N_WEBHOOK_SECRET,
        'idempotency-key': idempotencyKey,
      },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) logger.warn('n8n rejected site event', { event: event.name, status: response.status })
    return response.ok
  } catch (error) {
    logger.error('n8n unreachable', { event: event.name, error: String(error) })
    return false
  }
}
