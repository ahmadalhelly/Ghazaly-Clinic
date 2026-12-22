import config from '@payload-config'
import { getPayload } from 'payload'

import type { Specialty } from '@/domain/procedure'
import { standIn, toPicture } from '@/lib/media'

const STAND_INS: Record<string, string> = {
  Vaser: 'spec-body',
  'Deep Plane': 'spec-face',
  'Natural Lift': 'spec-breast',
  Piezo: 'spec-nose',
  Lipofilling: 'spec-fat',
  Men: 'spec-men',
}

// Categories in their dashboard order (the wheel's order), each with its published procedures.
export async function loadSpecialties(): Promise<Specialty[]> {
  const payload = await getPayload({ config })
  const [categories, procedures] = await Promise.all([
    payload.find({ collection: 'procedure-categories', sort: '_order', depth: 1, limit: 24, pagination: false, overrideAccess: false }),
    payload.find({ collection: 'procedures', sort: '_order', depth: 0, limit: 200, pagination: false, overrideAccess: false }),
  ])
  return categories.docs.map((category) => ({
    id: category.id,
    name: category.name,
    term: category.term ?? '',
    summary: category.summary ?? '',
    photo: toPicture(category.image, standIn(STAND_INS[category.term ?? ''] ?? 'spec-body', category.name)),
    procedures: procedures.docs
      .filter((procedure) => procedure.category === category.id)
      .map((procedure) => ({ slug: procedure.slug, title: procedure.title, term: procedure.term ?? '' })),
  }))
}
