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

// Payload prefixes uploads with the public site URL; next/image only optimizes same-origin paths without remotePatterns.
export function sitePath(url: string): string {
  if (url.startsWith('/')) return url
  const parsed = new URL(url)
  return `${parsed.pathname}${parsed.search}`
}

export function standIn(name: string, alt: string, width = 720, height = 900): Picture {
  return { src: `/stand-in/${name}.webp`, alt, width, height }
}
