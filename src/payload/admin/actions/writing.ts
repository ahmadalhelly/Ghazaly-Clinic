'use server'

import { z } from 'zod'

import { WRITING_MODELS, WRITING_TASKS, WRITING_TEXT_LIMIT, type WritingResult } from '@/domain/writing'
import { assistWriting } from '@/features/writing-assistant/assistant'
import { createRateLimiter } from '@/lib/rate-limit'

import { requirePermission } from '../session'

const perUser = createRateLimiter({ limit: 40, windowMs: 60 * 60_000 })

const request = z
  .object({
    task: z.enum(WRITING_TASKS),
    text: z.string().trim().min(2).max(WRITING_TEXT_LIMIT),
  })
  .strict()

export async function requestWriting(raw: unknown): Promise<WritingResult> {
  const { payload, user } = await requirePermission('content')
  const parsed = request.safeParse(raw)
  if (!parsed.success) return { ok: false, reason: 'invalid' }
  if (!user || !perUser(String(user.id))) return { ok: false, reason: 'busy' }

  const settings = await payload.findGlobal({ slug: 'integrations', depth: 0, overrideAccess: true, context: { revealSecrets: true } })
  if (!settings.anthropicApiKey) return { ok: false, reason: 'missingKey' }
  const model = WRITING_MODELS.find((option) => option === settings.writingModel) ?? 'opus'

  return assistWriting({ apiKey: settings.anthropicApiKey, model, houseStyle: settings.writingStyle, ...parsed.data })
}
