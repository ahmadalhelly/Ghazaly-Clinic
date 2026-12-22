import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import { PAGE_SLUG } from '@/domain/custom-section'

import { isListed, toProcedureDetails, type ProcedureDetails } from './procedure-details'

const MAX_SLUG_LENGTH = 80

export const loadProcedure = cache(async (slug: string): Promise<ProcedureDetails | null> => {
  if (slug.length > MAX_SLUG_LENGTH || !PAGE_SLUG.test(slug)) return null
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'procedures',
    where: { slug: { equals: slug } },
    depth: 1,
    limit: 1,
    pagination: false,
    overrideAccess: false,
  })
  return docs[0] ? toProcedureDetails(docs[0]) : null
})

export async function listedProcedures(): Promise<{ slug: string; updatedAt: string }[]> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'procedures',
    select: { slug: true, body: true, seo: { noIndex: true }, updatedAt: true },
    sort: '_order',
    depth: 0,
    pagination: false,
    overrideAccess: false,
  })
  return docs.filter(isListed).map(({ slug, updatedAt }) => ({ slug, updatedAt }))
}
