import config from '@payload-config'
import { getPayload } from 'payload'

import type { Picture } from '@/domain/media'
import { shortReelTitle, type ReelPlacement } from '@/domain/reel'
import { DOCTOR_PHOTOS } from '@/lib/clinic-images'
import { sitePath, toPicture } from '@/lib/media'
import { PLATFORM_NAME, type ReelPlatform } from '@/lib/social/platforms'
import type { Procedure, ProcedureCategory, Reel as ReelDoc } from '@/payload-types'

type PlatformLink = { href: string; platform: string }

export type ReelVideo = { kind: 'file'; src: string; type: string; fallback?: PlatformLink } | ({ kind: 'link' } & PlatformLink) | null

export type Reel = {
  id: number
  title: string
  short: string
  tag: string
  specialty: string
  poster: Picture
  zoom?: number
  video: ReelVideo
  specialtyId: number | null
  procedureId: number | null
  placements: ReelPlacement[]
}

// Until a cover is uploaded, each reel borrows a crop of the doctor's portraits, as in the design.
type Poster = { picture: Picture; focus: string; zoom?: number }

const POSTERS: Poster[] = [
  { picture: DOCTOR_PHOTOS.office, focus: '28% 0', zoom: 1.3 },
  { picture: DOCTOR_PHOTOS.banner, focus: '86% 50%' },
  { picture: DOCTOR_PHOTOS.casual, focus: '50% 20%' },
  { picture: DOCTOR_PHOTOS.banner, focus: '70% 40%', zoom: 1.25 },
  { picture: DOCTOR_PHOTOS.office, focus: '60% 10%', zoom: 1.15 },
  { picture: DOCTOR_PHOTOS.casual, focus: '35% 30%', zoom: 1.2 },
]

function category(procedure: number | Procedure | null | undefined): ProcedureCategory | null {
  if (!procedure || typeof procedure === 'number') return null
  return typeof procedure.category === 'object' ? procedure.category : null
}

type VideoFields = Pick<ReelDoc, 'id' | 'source' | 'video' | 'externalUrl' | 'platformId'>

// Facebook and Instagram reels stream from Meta through a redirect that always carries a fresh link.
function video({ id, source, video: file, externalUrl, platformId }: VideoFields): ReelVideo {
  if ((source === 'facebook' || source === 'instagram') && (platformId || externalUrl)) {
    const fallback = externalUrl?.startsWith('https://') ? { href: externalUrl, platform: PLATFORM_NAME[source] } : undefined
    return { kind: 'file', src: `/api/public/reels/${id}/video`, type: 'video/mp4', fallback }
  }
  if (source === 'upload') {
    if (!file || typeof file === 'number' || !file.url || !file.mimeType?.startsWith('video/')) return null
    return { kind: 'file', src: sitePath(file.url), type: file.mimeType }
  }
  return externalUrl?.startsWith('https://') ? { kind: 'link', href: externalUrl, platform: PLATFORM_NAME[source as ReelPlatform] ?? source } : null
}

export async function loadReels(): Promise<Reel[]> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({ collection: 'reels', sort: '_order', depth: 2, limit: 60, pagination: false, overrideAccess: false })
  return docs.map((reel, index) => {
    const fallback: Poster = POSTERS[index % POSTERS.length] ?? { picture: DOCTOR_PHOTOS.banner, focus: '50% 50%' }
    const hasCover = typeof reel.cover === 'object' && reel.cover !== null
    const specialty = category(reel.procedure)?.name ?? ''
    return {
      id: reel.id,
      title: reel.title,
      short: reel.shortTitle || shortReelTitle(reel.title),
      tag: specialty || 'الكشف',
      specialty,
      poster: toPicture(reel.cover, { ...fallback.picture, focus: fallback.focus }),
      zoom: hasCover ? undefined : fallback.zoom,
      video: video(reel),
      specialtyId: category(reel.procedure)?.id ?? null,
      procedureId: typeof reel.procedure === 'object' ? (reel.procedure?.id ?? null) : null,
      placements: reel.placements?.length ? reel.placements : ['videos'],
    }
  })
}
