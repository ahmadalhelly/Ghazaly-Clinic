'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'

import { requirePermission } from '../session'

const SOURCES = [
  { source: 'instagram', hosts: ['instagram.com'], title: 'ريل من إنستجرام' },
  { source: 'tiktok', hosts: ['tiktok.com'], title: 'ريل من تيك توك' },
  { source: 'youtube', hosts: ['youtube.com', 'youtu.be'], title: 'شورت من يوتيوب' },
] as const

function sourceOf(url: URL) {
  const host = url.hostname.toLowerCase()
  return SOURCES.find((item) => item.hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`)))
}

export async function addReelFromLink(formData: FormData): Promise<void> {
  const { payload, user } = await requirePermission('content')
  const admin = payload.config.routes.admin
  const parsed = z.string().url().max(500).safeParse(formData.get('url'))
  const url = parsed.success ? new URL(parsed.data) : null
  const match = url?.protocol === 'https:' ? sourceOf(url) : undefined
  if (!url || !match) redirect(`${admin}/content?tab=reels&error=link`)

  const reel = await payload.create({
    collection: 'reels',
    data: { title: match.title, source: match.source, externalUrl: url.toString(), _status: 'draft' },
    draft: true,
    locale: 'ar',
    overrideAccess: false,
    user,
  })
  redirect(`${admin}/collections/reels/${reel.id}`)
}
