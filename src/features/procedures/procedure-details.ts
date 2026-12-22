import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'

import type { Picture } from '@/domain/media'
import { toPicture } from '@/lib/media'
import type { Media, Procedure } from '@/payload-types'

const NO_PICTURE: Picture = { src: '', alt: '', width: 1, height: 1 }

export type ProcedureFact = { label: string; value: string }
export type ProcedureQuestion = { id: string; question: string; answer: string }

export type ProcedureDetails = {
  id: number
  slug: string
  title: string
  term: string
  specialtyId: number
  summary: string
  photos: Picture[]
  facts: ProcedureFact[]
  body: SerializedEditorState | null
  questions: ProcedureQuestion[]
  seo: { title: string; description: string; image: Picture | null }
  isListed: boolean
}

export function pictureOf(media: number | Media | null | undefined): Picture | null {
  const picture = toPicture(media, NO_PICTURE)
  return picture.src ? picture : null
}

// The editor saves a lone empty paragraph once someone clicks into the field, which is still "no text".
export function hasText(node: unknown): boolean {
  if (typeof node !== 'object' || node === null) return false
  if ('text' in node && typeof node.text === 'string' && node.text.trim()) return true
  if ('type' in node && node.type === 'upload') return true
  return 'children' in node && Array.isArray(node.children) && node.children.some(hasText)
}

// A page with only a name repeats its neighbours, so Google sees it once the clinic has written the explanation.
export function isListed(doc: Pick<Procedure, 'body' | 'seo'>): boolean {
  return doc.seo?.noIndex !== true && hasText(doc.body?.root)
}

// Before/after photos never come in through the gallery: only their own section checks the patient's consent.
function photosOf(doc: Procedure): Picture[] {
  const gallery = (doc.gallery ?? []).filter((media) => typeof media === 'object' && media.purpose === 'site')
  const photos = [doc.image, ...gallery].flatMap((media) => pictureOf(media) ?? [])
  return photos.filter((photo, k) => photos.findIndex((other) => other.src === photo.src) === k)
}

export function toProcedureDetails(doc: Procedure): ProcedureDetails {
  const facts = [
    { label: 'مدة العملية', value: doc.duration?.trim() ?? '' },
    { label: 'فترة النقاهة', value: doc.recovery?.trim() ?? '' },
  ]
  return {
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    term: doc.term ?? '',
    specialtyId: typeof doc.category === 'object' ? doc.category.id : doc.category,
    summary: doc.summary?.trim() ?? '',
    photos: photosOf(doc),
    facts: facts.filter((fact) => fact.value),
    // Payload's generated type and the renderer's type describe the same stored JSON.
    body: hasText(doc.body?.root) ? (doc.body as SerializedEditorState) : null,
    questions: (doc.faqs ?? []).map(({ id, question, answer }, k) => ({ id: id ?? String(k), question, answer })),
    seo: {
      title: doc.seo?.title ?? '',
      description: doc.seo?.description ?? '',
      image: pictureOf(doc.seo?.image),
    },
    isListed: isListed(doc),
  }
}
