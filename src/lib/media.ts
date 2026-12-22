import type { Picture } from '@/domain/media'
import type { Media } from '@/payload-types'

// Relations come back as an id when not populated, or null when the slot is empty;
// either way the page shows its stand-in instead of a broken image.
export function toPicture(media: Media | number | null | undefined, fallback: Picture): Picture {
  if (!media || typeof media === 'number' || !media.url || !media.width || !media.height) return fallback
  if (!media.mimeType?.startsWith('image/')) return fallback
  const hasFocus = typeof media.focalX === 'number' && typeof media.focalY === 'number'
  return {
    src: sitePath(media.url),
    alt: media.alt || fallback.alt,
    width: media.width,
    height: media.height,
    focus: hasFocus ? `${media.focalX}% ${media.focalY}%` : fallback.focus,
  }
}

const NO_PICTURE: Picture = { src: '', alt: '', width: 1, height: 1 }

export function pictureOf(media: number | Media | null | undefined): Picture | null {
  const picture = toPicture(media, NO_PICTURE)
  return picture.src ? picture : null
}

// Before/after photos are left out: only the results sections ask the visitor first and check the patient's consent.
export function sitePhoto(media: number | Media | null | undefined): Picture | null {
  return typeof media === 'object' && media?.purpose === 'site' ? pictureOf(media) : null
}

// Payload prefixes uploads with the public site URL; next/image only optimizes same-origin paths without remotePatterns.
export function sitePath(url: string): string {
  if (url.startsWith('/')) return url
  const parsed = new URL(url)
  return `${parsed.pathname}${parsed.search}`
}

export function standIn(name: string, alt: string, width = 720, height = 900): Picture {
  return { src: `/stand-in/${name}.webp`, alt, width, height }
}
