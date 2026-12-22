import { z } from 'zod'

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'

// Visitors type Arabic digits, spaces, dashes or a +20 prefix; the clinic stores 01xxxxxxxxx.
export function toLocalMobile(raw: string): string {
  const digits = raw.replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d))).replace(/[^\d+]/g, '')
  return digits.replace(/^(?:\+|00)?20(?=1)/, '0')
}

export const EGYPTIAN_MOBILE = /^01[0125]\d{8}$/

export const bookingSchema = z
  .object({
    requestId: z.string().uuid(),
    branch: z.enum(['tanta', 'tagamoa', 'online']),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    name: z.string().trim().min(3).max(80),
    phone: z.string().max(24).transform(toLocalMobile).pipe(z.string().regex(EGYPTIAN_MOBILE)),
    procedure: z.string().trim().max(120).optional(),
    // Hidden from people; a filled value means a bot filled every field it found.
    website: z.string().max(200).optional(),
    utmSource: z.string().max(80).optional(),
    utmCampaign: z.string().max(120).optional(),
    adClick: z
      .string()
      .regex(/^fb\.1\.\d{13}\.[\w-]{1,250}$/)
      .optional()
      .catch(undefined),
  })
  .strict()

export type BookingInput = z.input<typeof bookingSchema>

export type BookingResult = { ok: true } | { ok: false; reason: 'invalid' | 'date' | 'busy' | 'send' }
