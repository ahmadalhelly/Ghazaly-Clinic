import { logger } from '../logger'
import { GRAPH } from './meta'

const TIMEOUT_MS = 8_000

type Conversion = {
  pixelId: string
  token: string
  eventId: string
  siteUrl: string
  ip: string
  userAgent: string
  click?: string
  now: number
}

// No name, phone or procedure: Meta gets that a booking happened and the connection it came from.
export function bookingConversion({ eventId, siteUrl, ip, userAgent, click, now }: Omit<Conversion, 'pixelId' | 'token'>) {
  return {
    event_name: 'Schedule',
    event_time: Math.floor(now / 1000),
    event_id: eventId,
    action_source: 'website',
    event_source_url: new URL('/', siteUrl).toString(),
    user_data: { client_ip_address: ip, client_user_agent: userAgent, ...(click && { fbc: click }) },
  }
}

export async function sendBookingConversion({ pixelId, token, ...conversion }: Conversion): Promise<void> {
  try {
    const response = await fetch(`${GRAPH}/${pixelId}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ data: [bookingConversion(conversion)] }),
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) logger.warn('meta refused the booking event', { status: response.status })
  } catch (error) {
    logger.warn('meta unreachable for the booking event', { error: String(error) })
  }
}
