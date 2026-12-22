import type { MetadataRoute } from 'next'

import { listedArticles } from '@/features/articles/load-articles'
import { hasProfile } from '@/features/doctor/doctor-profile'
import { listedProcedures } from '@/features/procedures/load-procedure'
import { loadAllCases } from '@/features/results/load-cases'
import { siteUrl } from '@/lib/seo'
import { getHome } from '@/payload/content'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [procedures, results, articles, home] = await Promise.all([listedProcedures(), loadAllCases(), listedArticles(), getHome()])
  return [
    { url: siteUrl('/') },
    { url: siteUrl('/procedures') },
    { url: siteUrl('/branches') },
    { url: siteUrl('/booking') },
    ...(hasProfile(home) ? [{ url: siteUrl('/doctor') }] : []),
    ...(results.cases.length > 0 ? [{ url: siteUrl('/results') }] : []),
    ...(articles.length > 0 ? [{ url: siteUrl('/articles') }] : []),
    ...procedures.map(({ slug, updatedAt }) => ({ url: siteUrl(`/procedures/${slug}`), lastModified: updatedAt })),
    ...articles.map(({ slug, updatedAt }) => ({ url: siteUrl(`/articles/${slug}`), lastModified: updatedAt })),
  ]
}
