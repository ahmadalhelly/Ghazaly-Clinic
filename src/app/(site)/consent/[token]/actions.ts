'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { answerConsent, consentToken } from '@/features/consent/consent-service'
import { createRateLimiter } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'

const rateLimit = createRateLimiter({ limit: 10, windowMs: 60 * 60 * 1000 })
const input = z.object({ token: consentToken, answer: z.enum(['grant', 'revoke']) })

export async function submitConsent(formData: FormData): Promise<void> {
  const parsed = input.safeParse(Object.fromEntries(formData))
  if (!parsed.success || !rateLimit(clientIp(await headers()))) redirect('/consent/invalid')

  const saved = await answerConsent(parsed.data.token, parsed.data.answer)
  redirect(saved ? `/consent/${parsed.data.token}?done=${parsed.data.answer}` : `/consent/${parsed.data.token}`)
}
