import type { Picture } from './media'

export const SECTION_ANCHORS = [
  { value: 'hero', label: 'بعد الواجهة' },
  { value: 'specialties', label: 'بعد عجلة التخصصات' },
  { value: 'reels', label: 'بعد الريلز' },
  { value: 'results', label: 'بعد النتائج' },
  { value: 'doctor', label: 'بعد عن الدكتور' },
  { value: 'branches', label: 'بعد الفروع' },
] as const

export type SectionAnchor = (typeof SECTION_ANCHORS)[number]['value']

export const PAGE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// Paths the site or the dashboard already own; a page with one of these slugs would never be reachable.
export const RESERVED_SLUGS = new Set([
  'admin',
  'api',
  'consent',
  'maintenance',
  'privacy',
  'terms',
  'procedures',
  'results',
  'articles',
  'doctor',
  'branches',
  'booking',
  'media',
  '_next',
])

export const ACTION_KINDS = [
  { value: 'none', label: 'من غير زرار' },
  { value: 'book', label: 'فتح الحجز' },
  { value: 'whatsapp', label: 'واتساب العيادة' },
  { value: 'link', label: 'لينك' },
] as const

export type SectionAction = { kind: 'book'; label: string; procedure: string } | { kind: 'link'; label: string; href: string }

// Only paths on the site or https addresses; anything else (javascript:, data:, http:) is dropped.
export function isSafeHref(href: string): boolean {
  if (href.startsWith('/')) return !href.startsWith('//')
  try {
    return new URL(href).protocol === 'https:'
  } catch {
    return false
  }
}

export type WheelCard = { id: string; title: string; text: string; photo: Picture | null; action: SectionAction | null }

export type SectionBlock =
  | { id: string; kind: 'text'; text: string; action: SectionAction | null }
  | { id: string; kind: 'imageText'; text: string; photo: Picture; photoSide: 'start' | 'end'; action: SectionAction | null }
  | { id: string; kind: 'wheel'; cards: WheelCard[]; dial: boolean }

export type CustomSection = {
  id: number
  anchor: SectionAnchor | null
  eyebrow: string
  title: string
  blocks: SectionBlock[]
}
