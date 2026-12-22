import config from '@payload-config'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'

import type { Filter } from '@/components/ui/FilterChips/FilterChips'
import type { Picture } from '@/domain/media'
import { standIn, toPicture } from '@/lib/media'

export type CaseStudy = {
  id: string
  procedure: string
  procedureSlug: string | null
  label: string
  filter: string
  before: Picture
  after: Picture
  /** Stand-in photos show the same picture twice, the «before» one muted. */
  standIn: boolean
}

export type Results = { filters: Filter[]; cases: CaseStudy[] }

const RAIL_LIMIT = 48
const PAGE_LIMIT = 200

const STAND_IN_FILTERS: Filter[] = [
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
      return { id: `stand-in-${k}`, procedure, procedureSlug: null, label, filter, before: photo, after: photo, standIn: true }
    }),
  }
}

// Only cases with a published page and a granted, unexpired patient consent reach the site.
async function publishedCases({ only, limit = RAIL_LIMIT }: { only?: Where; limit?: number } = {}): Promise<Results> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'case-studies',
    sort: '_order',
    depth: 2,
    limit,
    pagination: false,
    overrideAccess: false,
    where: {
      ...only,
      'consent.status': { equals: 'granted' },
      or: [{ 'consent.expiresAt': { exists: false } }, { 'consent.expiresAt': { greater_than: new Date().toISOString() } }],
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
    return [
      {
        id: String(doc.id),
        procedure: procedure.title,
        procedureSlug: procedure.slug,
        label: category.name,
        filter: String(category.id),
        before,
        after,
        standIn: false,
      },
    ]
  })

  return { filters: [...filters].map(([key, label]) => ({ key, label })), cases }
}

export async function loadCases(): Promise<Results> {
  const results = await publishedCases()
  return results.cases.length > 0 ? results : standInResults()
}

// Inner pages show real cases or nothing: a stand-in there would read as the clinic's own result.
export const loadProcedureCases = (procedureId: number): Promise<Results> => publishedCases({ only: { procedure: { equals: procedureId } } })

export const loadAllCases = cache((): Promise<Results> => publishedCases({ limit: PAGE_LIMIT }))
