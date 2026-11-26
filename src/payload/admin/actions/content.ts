'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'

import { createReelDraft, draftFromLink, importedLinks, loadPageReels } from '@/features/reels/import-reels'
import { platformOf } from '@/lib/social/platforms'

import { requirePermission } from '../session'

const MAX_IMPORT = 20

export async function addReelFromLink(formData: FormData): Promise<void> {
  const { payload, user } = await requirePermission('content')
  const admin = payload.config.routes.admin
  const parsed = z.string().url().max(500).safeParse(formData.get('url'))
  const link = parsed.success ? parsed.data : null
  const platform = link ? platformOf(link) : null
  if (!link || !platform) redirect(`${admin}/content?tab=reels&error=link`)

  const draft = await draftFromLink(payload, new URL(link).toString(), platform, formData.get('coverConfirmed') === 'on')
  const id = await createReelDraft(payload, user, draft)
  redirect(`${admin}/content?tab=reels&reel=${id}`)
}

const importInput = z.object({
  keys: z
    .array(z.string().regex(/^(facebook|instagram):\d{1,30}$/))
    .min(1)
    .max(MAX_IMPORT),
  coverConfirmed: z.literal('on').optional(),
})

// The browser only sends reel ids; captions, links and covers are re-read from Meta on the server.
export async function importPageReels(formData: FormData): Promise<void> {
  const { payload, user } = await requirePermission('content')
  const admin = payload.config.routes.admin
  const parsed = importInput.safeParse({ keys: formData.getAll('key'), coverConfirmed: formData.get('coverConfirmed') ?? undefined })
  if (!parsed.success) redirect(`${admin}/content?tab=reels&pull=1&error=pick`)

  const page = await loadPageReels(payload)
  if (page.state !== 'ok') redirect(`${admin}/content?tab=reels&pull=1&error=meta`)

  const wanted = new Set(parsed.data.keys)
  const chosen = page.reels.filter((reel) => wanted.has(reel.key))
  const existing = await importedLinks(
    payload,
    chosen.map((reel) => reel.permalink),
  )
  let added = 0
  for (const reel of chosen) {
    if (existing.has(reel.permalink)) continue
    await createReelDraft(payload, user, {
      platform: reel.platform,
      link: reel.permalink,
      caption: reel.caption,
      thumbnail: reel.thumbnail,
      coverConfirmed: parsed.data.coverConfirmed === 'on',
    })
    added += 1
  }
  redirect(`${admin}/content?tab=reels&imported=${added}`)
}
