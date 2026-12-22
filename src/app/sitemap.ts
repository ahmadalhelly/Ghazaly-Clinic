import type { MetadataRoute } from 'next'

import { listedProcedures } from '@/features/procedures/load-procedure'
import { loadAllCases } from '@/features/results/load-cases'
import { siteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [procedures, results] = await Promise.all([listedProcedures(), loadAllCases()])
  return [
    { url: siteUrl('/') },
    { url: siteUrl('/procedures') },
    ...(results.cases.length > 0 ? [{ url: siteUrl('/results') }] : []),
    ...procedures.map(({ slug, updatedAt }) => ({ url: siteUrl(`/procedures/${slug}`), lastModified: updatedAt })),
  ]
}
