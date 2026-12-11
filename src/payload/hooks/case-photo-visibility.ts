import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, PayloadRequest } from 'payload'

import type { CaseStudy } from '@/payload-types'

import { hasValidConsent } from '../collections/CaseStudies'

// Used when a granted consent has no end date.
const NO_END = '9999-12-31T00:00:00.000Z'

const mediaId = (ref: CaseStudy['before'] | undefined): number | null => (typeof ref === 'object' && ref !== null ? ref.id : (ref ?? null))

const photosOf = (doc: Partial<CaseStudy> | undefined) => [mediaId(doc?.before), mediaId(doc?.after)].filter((id): id is number => id !== null)

// A before/after photo is public only while a published case shows it under a valid consent;
// the date it stays public until is stored on the photo so the media read rule can check it without a join.
async function refresh(req: PayloadRequest, photo: number): Promise<void> {
  const { docs } = await req.payload.find({
    collection: 'case-studies',
    where: { _status: { equals: 'published' }, or: [{ before: { equals: photo } }, { after: { equals: photo } }] },
    depth: 0,
    limit: 50,
    overrideAccess: true,
    req,
  })
  const until = docs
    .filter((doc) => hasValidConsent(doc))
    .map((doc) => doc.consent?.expiresAt ?? NO_END)
    .sort()
    .at(-1)
  // Written straight to the database: it is derived state, not an edit, so it skips the watermark and audit hooks.
  await req.payload.db.updateOne({ collection: 'media', id: photo, data: { publicUntil: until ?? null }, req, returning: false })
}

async function refreshAll(req: PayloadRequest, ...docs: (Partial<CaseStudy> | undefined)[]): Promise<void> {
  for (const photo of new Set(docs.flatMap(photosOf))) await refresh(req, photo)
}

export const syncPhotoVisibility: CollectionAfterChangeHook<CaseStudy> = async ({ doc, previousDoc, req }) => {
  await refreshAll(req, doc, previousDoc)
  return doc
}

export const hidePhotosOfDeletedCase: CollectionAfterDeleteHook<CaseStudy> = async ({ doc, req }) => {
  await refreshAll(req, doc)
}
