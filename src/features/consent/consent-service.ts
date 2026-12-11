import config from '@payload-config'
import { getPayload } from 'payload'
import { z } from 'zod'

export const consentToken = z.string().regex(/^[A-Za-z0-9_-]{32}$/)

export type PhotoSide = 'before' | 'after'

export type ConsentPhoto = { filename: string; mimeType: string }

export type ConsentRequest = {
  id: number | string
  procedureTitle: string
  status: 'pending' | 'granted' | 'revoked' | 'expired'
  photos: Record<PhotoSide, ConsentPhoto | null>
}

type MediaRef = { filename?: string | null; mimeType?: string | null } | number | string | null | undefined

const photoOf = (media: MediaRef): ConsentPhoto | null =>
  typeof media === 'object' && media?.filename && media.mimeType?.startsWith('image/') ? { filename: media.filename, mimeType: media.mimeType } : null

export async function findConsentRequest(token: string): Promise<ConsentRequest | null> {
  if (!consentToken.safeParse(token).success) return null
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'case-studies',
    where: { 'consent.token': { equals: token } },
    limit: 1,
    depth: 1,
    draft: true,
    overrideAccess: true,
  })
  const doc = docs[0]
  if (!doc?.consent?.status) return null
  return {
    id: doc.id,
    procedureTitle: typeof doc.procedure === 'object' ? doc.procedure.title : '',
    status: doc.consent.status,
    photos: { before: photoOf(doc.before), after: photoOf(doc.after) },
  }
}

function addMonths(date: Date, months: number): Date {
  const result = new Date(date)
  result.setUTCMonth(result.getUTCMonth() + months)
  return result
}

export async function answerConsent(token: string, answer: 'grant' | 'revoke'): Promise<boolean> {
  const request = await findConsentRequest(token)
  if (!request) return false
  if (answer === 'grant' && request.status !== 'pending') return false
  if (answer === 'revoke' && request.status !== 'pending' && request.status !== 'granted') return false

  const payload = await getPayload({ config })
  const now = new Date()
  const consent =
    answer === 'grant'
      ? {
          status: 'granted' as const,
          grantedAt: now.toISOString(),
          expiresAt: addMonths(
            now,
            (await payload.findGlobal({ slug: 'booking-settings', overrideAccess: true })).consent?.validMonths ?? 24,
          ).toISOString(),
        }
      : { status: 'revoked' as const }

  await payload.update({
    collection: 'case-studies',
    id: request.id,
    // Written to the live document, not saved as a draft: a draft would leave the published case, and its photos, online.
    data: answer === 'grant' ? { consent } : { consent, _status: 'draft' },
    overrideAccess: true,
  })
  return true
}
