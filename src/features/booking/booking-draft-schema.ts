import { z } from 'zod'

// Sent by the booking sheet as soon as a visitor has typed a valid phone number,
// so an unfinished booking can be followed up by Noor.
export const bookingDraftSchema = z.object({
  draftKey: z.string().uuid(),
  phone: z.string().regex(/^\+?[0-9]{10,15}$/, 'رقم الموبايل مش مظبوط'),
  patientName: z.string().trim().max(80).optional(),
  branch: z.enum(['tanta', 'tagamoa', 'online']).optional(),
  procedure: z.string().trim().max(120).optional(),
  utmSource: z.string().max(80).optional(),
  utmCampaign: z.string().max(120).optional(),
})

export type BookingDraftInput = z.infer<typeof bookingDraftSchema>

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '')
  if (digits.startsWith('+')) return digits
  if (digits.startsWith('00')) return `+${digits.slice(2)}`
  if (digits.startsWith('01') && digits.length === 11) return `+2${digits}`
  return digits
}
