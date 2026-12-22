import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'

import type { Picture } from '@/domain/media'
import { pictureOf, sitePhoto } from '@/lib/media'
import { hasText, writtenBody } from '@/lib/rich-text'
import type { Procedure } from '@/payload-types'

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

// A page with only a name repeats its neighbours, so Google sees it once the clinic has written the explanation.
export function isListed(doc: Pick<Procedure, 'body' | 'seo'>): boolean {
  return doc.seo?.noIndex !== true && hasText(doc.body?.root)
}

// Before/after photos never come in through the gallery: only their own section checks the patient's consent.
function photosOf(doc: Procedure): Picture[] {
  const photos = [pictureOf(doc.image), ...(doc.gallery ?? []).map(sitePhoto)].filter((photo) => photo !== null)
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
    body: writtenBody(doc.body),
    questions: (doc.faqs ?? []).map(({ id, question, answer }, k) => ({ id: id ?? String(k), question, answer })),
    seo: {
      title: doc.seo?.title ?? '',
      description: doc.seo?.description ?? '',
      image: pictureOf(doc.seo?.image),
    },
    isListed: isListed(doc),
  }
}
