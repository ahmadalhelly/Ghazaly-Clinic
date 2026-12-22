'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'

import { createReelDraft, draftFromLink, draftOf, importedLinks, loadPageReels, refreshReelMedia } from '@/features/reels/import-reels'
import { DAY_TIMES, isWaiting } from '@/domain/publish-time'
import { REEL_PLACEMENTS } from '@/domain/reel'
import { type ReelViewCounts, viewsOfReels } from '@/features/reels/reel-views'
import { cairoInstant } from '@/lib/dates'
import { platformOf } from '@/lib/social/platforms'

import { requirePermission } from '../session'

const MAX_IMPORT = 20

export async function addReelFromLink(formData: FormData): Promise<void> {
  const { payload, user } = await requirePermission('content')
  const admin = payload.config.routes.admin
  const parsed = z.string().url().max(500).safeParse(formData.get('url'))
  const link = parsed.success ? parsed.data : null
  const platform = link ? platformOf(link) : null
  if (!link || !platform) redirect(`${admin}/reels?tab=reels&error=link`)

  const draft = await draftFromLink(payload, new URL(link).toString(), platform, formData.get('mediaConfirmed') === 'on')
  const id = await createReelDraft(payload, user, draft)
  redirect(`${admin}/reels?tab=reels&reel=${id}`)
}

const importInput = z.object({
  keys: z
    .array(z.string().regex(/^(facebook|instagram):\d{1,30}$/))
    .min(1)
    .max(MAX_IMPORT),
  mediaConfirmed: z.literal('on').optional(),
})

// The browser only sends reel ids; captions, links and covers are re-read from Meta on the server.
export async function importPageReels(formData: FormData): Promise<void> {
  const { payload, user } = await requirePermission('content')
  const admin = payload.config.routes.admin
  const parsed = importInput.safeParse({ keys: formData.getAll('key'), mediaConfirmed: formData.get('mediaConfirmed') ?? undefined })
  if (!parsed.success) redirect(`${admin}/reels?tab=reels&pull=1&error=pick`)

  const page = await loadPageReels(payload)
  if (page.state !== 'ok') redirect(`${admin}/reels?tab=reels&pull=1&error=meta`)

  const wanted = new Set(parsed.data.keys)
  const chosen = page.reels.filter((reel) => wanted.has(reel.key))
  const existing = await importedLinks(
    payload,
    chosen.map((reel) => reel.permalink),
  )
  let added = 0
  for (const reel of chosen) {
    if (existing.has(reel.permalink)) continue
    await createReelDraft(payload, user, { ...draftOf(reel), mediaConfirmed: parsed.data.mediaConfirmed === 'on' })
    added += 1
  }
  redirect(`${admin}/reels?tab=reels&imported=${added}`)
}

const statusInput = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1).max(100),
  intent: z.enum(['publish', 'draft']),
  placements: z.array(z.enum(REEL_PLACEMENTS)).max(REEL_PLACEMENTS.length),
})

const whenInput = z.discriminatedUnion('timing', [
  z.object({ timing: z.literal('now') }),
  z.object({ timing: z.literal('later'), day: z.iso.date(), time: z.enum(DAY_TIMES.map((slot) => slot.value)) }),
])

// Null publishes at once; undefined means the chosen time is missing or already gone.
function publishTime(formData: FormData): string | null | undefined {
  const parsed = whenInput.safeParse({ timing: formData.get('timing') ?? 'now', day: formData.get('day'), time: formData.get('time') })
  if (!parsed.success) return undefined
  if (parsed.data.timing === 'now') return null
  const instant = cairoInstant(parsed.data.day, parsed.data.time).toISOString()
  return isWaiting(instant) ? instant : undefined
}

export async function setReelsStatus(formData: FormData): Promise<void> {
  const parsed = statusInput.safeParse({
    ids: formData.getAll('id'),
    intent: formData.get('intent'),
    placements: formData.getAll('placement'),
  })
  const { payload, user } = await requirePermission(parsed.success && parsed.data.intent === 'publish' ? 'publish' : 'content')
  const admin = payload.config.routes.admin
  if (!parsed.success) redirect(`${admin}/reels?tab=reels&error=pick`)

  const { ids, intent, placements } = parsed.data
  if (intent === 'publish' && placements.length === 0) redirect(`${admin}/reels?tab=reels&error=place`)
  const publishAt = intent === 'publish' ? publishTime(formData) : null
  if (publishAt === undefined) redirect(`${admin}/reels?tab=reels&error=when`)
  const status = intent === 'publish' ? 'published' : 'draft'
  for (const id of new Set(ids)) {
    await payload.update({
      collection: 'reels',
      id,
      data: intent === 'publish' ? { _status: status, publishAt, placements: [...new Set(placements)] } : { _status: status, publishAt },
      locale: 'ar',
      overrideAccess: false,
      user,
    })
  }
  const done = intent === 'draft' ? 'unpublished' : publishAt ? 'scheduled' : 'published'
  redirect(`${admin}/reels?tab=reels&${done}=${ids.length}`)
}

export async function deleteReels(formData: FormData): Promise<void> {
  const { payload, user } = await requirePermission('publish')
  const admin = payload.config.routes.admin
  const parsed = statusInput.shape.ids.safeParse(formData.getAll('id'))
  if (!parsed.success) redirect(`${admin}/reels?tab=reels&error=pick`)
  const ids = [...new Set(parsed.data)]
  const { docs } = await payload.delete({ collection: 'reels', where: { id: { in: ids } }, overrideAccess: false, user })
  redirect(`${admin}/reels?tab=reels&deleted=${docs.length}`)
}

export async function pullReelMedia(formData: FormData): Promise<void> {
  const { payload, user } = await requirePermission('content')
  const admin = payload.config.routes.admin
  const parsed = statusInput.shape.ids.safeParse(formData.getAll('id'))
  if (!parsed.success) redirect(`${admin}/reels?tab=reels&error=pick`)
  const updated = await refreshReelMedia(payload, user, [...new Set(parsed.data)])
  redirect(`${admin}/reels?tab=reels&refreshed=${updated}`)
}

const viewIds = z.array(z.number().int().positive()).min(1).max(50)

export async function loadReelViews(ids: number[]): Promise<ReelViewCounts> {
  const parsed = viewIds.safeParse(ids)
  if (!parsed.success) return { views: {}, problem: null }
  const { payload } = await requirePermission('content')
  return viewsOfReels(payload, [...new Set(parsed.data)])
}
