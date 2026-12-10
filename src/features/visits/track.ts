import config from '@payload-config'
import { getPayload } from 'payload'
import { z } from 'zod'

import { AD_CLICKS, VISIT_KINDS } from '@/domain/visit'
import { classifyChannel, referrerHost } from '@/lib/traffic-channel'
import { queueVisit } from '@/payload/visits/record-visit'
import { declinesTracking, deviceOf, isBot, visitorKey } from '@/payload/visits/visitor'

const text = (max: number) => z.string().trim().max(max).optional()

export const visitBeacon = z
  .object({
    kind: z.enum(VISIT_KINDS).exclude(['booking']),
    path: z
      .string()
      .max(300)
      .regex(/^\/(?!\/)[^\s?#]*$/),
    entry: z.boolean().optional(),
    referrer: text(500),
    utmSource: text(120),
    utmMedium: text(120),
    utmCampaign: text(120),
    click: z.enum(AD_CLICKS).optional(),
    specialty: z.number().int().positive().optional(),
  })
  .strict()

const SPECIALTIES_TTL_MS = 5 * 60_000
let specialties: { ids: Set<number>; at: number } | null = null

async function knownSpecialty(id: number | undefined): Promise<number | null> {
  if (id === undefined) return null
  if (!specialties || Date.now() - specialties.at > SPECIALTIES_TTL_MS) {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({ collection: 'procedure-categories', pagination: false, depth: 0, select: {}, overrideAccess: true })
    specialties = { ids: new Set(docs.map((doc) => doc.id)), at: Date.now() }
  }
  return specialties.ids.has(id) ? id : null
}

type Context = { headers: Headers; ip: string; isStaff: boolean; siteHost: string }

export async function trackVisit(raw: unknown, { headers, ip, isStaff, siteHost }: Context): Promise<'saved' | 'ignored' | 'invalid'> {
  const parsed = visitBeacon.safeParse(raw)
  if (!parsed.success) return 'invalid'
  const userAgent = headers.get('user-agent') ?? ''
  if (isStaff || isBot(userAgent) || declinesTracking(headers) || parsed.data.path.startsWith('/admin')) return 'ignored'

  const beacon = parsed.data
  const specialty = beacon.kind === 'specialty' ? await knownSpecialty(beacon.specialty) : null
  if (beacon.kind === 'specialty' && specialty === null) return 'ignored'
  const channel = beacon.entry ? classifyChannel(beacon, siteHost) : null
  queueVisit({
    kind: beacon.kind,
    path: beacon.path,
    specialty,
    visitor: visitorKey(ip, userAgent),
    channel,
    source: channel ? (beacon.utmSource?.toLowerCase() ?? referrerHost(beacon.referrer)) : null,
    campaign: channel ? (beacon.utmCampaign ?? null) : null,
    device: deviceOf(userAgent),
  })
  return 'saved'
}

