import config from '@payload-config'
import { getPayload } from 'payload'

import type { Picture } from '@/domain/media'
import { standIn, toPicture } from '@/lib/media'

export type CaseFilter = { key: string; label: string }

export type CaseStudy = {
  id: string
  procedure: string
  label: string
  filter: string
  before: Picture
  after: Picture
  /** Stand-in photos show the same picture twice, the «before» one muted. */
  standIn: boolean
}

export type Results = { filters: CaseFilter[]; cases: CaseStudy[] }

const STAND_IN_FILTERS: CaseFilter[] = [
  { key: 'body', label: 'الجسم' },
  { key: 'face', label: 'الوجه والجفون' },
  { key: 'nose', label: 'الأنف' },
  { key: 'men', label: 'للرجال' },
]

const STAND_IN_CASES: [string, string, string][] = [
  ['شفط البطن بالفيزر', 'نحت الجسم', 'body'],
  ['شد الوجه والرقبة Deep Plane', 'الوجه', 'face'],
  ['تجميل الأنف بتقنية Piezo', 'الأنف', 'nose'],
  ['الجفون العلوية', 'الجفون', 'face'],
  ['شد البطن', 'نحت الجسم', 'body'],
  ['علاج التثدي', 'للرجال', 'men'],
]

function standInResults(): Results {
  return {
    filters: STAND_IN_FILTERS,
    cases: STAND_IN_CASES.map(([procedure, label, filter], k) => {
      const photo = standIn(`case-${k + 1}`, procedure, 560, 700)
      return { id: `stand-in-${k}`, procedure, label, filter, before: photo, after: photo, standIn: true }
    }),
  }
}

// Only cases with a published page and a granted, unexpired patient consent reach the site.
export async function loadCases(now = new Date()): Promise<Results> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'case-studies',
    sort: '_order',
    depth: 2,
    limit: 48,
    pagination: false,
    overrideAccess: false,
    where: {
      'consent.status': { equals: 'granted' },
      or: [{ 'consent.expiresAt': { exists: false } }, { 'consent.expiresAt': { greater_than: now.toISOString() } }],
    },
  })

  const filters = new Map<string, string>()
  const cases = docs.flatMap((doc): CaseStudy[] => {
    const procedure = typeof doc.procedure === 'object' ? doc.procedure : null
    const category = procedure && typeof procedure.category === 'object' ? procedure.category : null
    if (!procedure || !category) return []
    const fallback = standIn('case-1', procedure.title, 560, 700)
    const before = toPicture(doc.before, fallback)
    const after = toPicture(doc.after, fallback)
    if (before === fallback || after === fallback) return []
    filters.set(String(category.id), category.name)
    return [{ id: String(doc.id), procedure: procedure.title, label: category.name, filter: String(category.id), before, after, standIn: false }]
  })

  if (cases.length === 0) return standInResults()
  return { filters: [...filters].map(([key, label]) => ({ key, label })), cases }
}
