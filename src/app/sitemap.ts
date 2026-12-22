import type { MetadataRoute } from 'next'

import { listedProcedures } from '@/features/procedures/load-procedure'
import { siteUrl } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const procedures = await listedProcedures()
  return [
    { url: siteUrl('/') },
    { url: siteUrl('/procedures') },
    ...procedures.map(({ slug, updatedAt }) => ({ url: siteUrl(`/procedures/${slug}`), lastModified: updatedAt })),
  ]
}
