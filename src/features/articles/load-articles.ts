import config from '@payload-config'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'

import { PAGE_SLUG } from '@/domain/custom-section'

import { toArticleCard, toArticleDetails, type ArticleCard, type ArticleDetails } from './article-details'

const MAX_SLUG_LENGTH = 120
const LIST_LIMIT = 200

// An article dated ahead waits for its day even when it is already published.
const isOut = (): Where => ({ or: [{ publishedAt: { exists: false } }, { publishedAt: { less_than_equal: new Date().toISOString() } }] })

export const loadArticles = cache(async (): Promise<ArticleCard[]> => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'articles',
    select: { slug: true, title: true, excerpt: true, cover: true, procedure: true, publishedAt: true, updatedAt: true },
    where: isOut(),
    sort: '-publishedAt',
    depth: 1,
    limit: LIST_LIMIT,
    pagination: false,
    overrideAccess: false,
  })
  return docs.map(toArticleCard)
})

export const loadArticle = cache(async (slug: string): Promise<ArticleDetails | null> => {
  if (slug.length > MAX_SLUG_LENGTH || !PAGE_SLUG.test(slug)) return null
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'articles',
    where: { and: [{ slug: { equals: slug } }, isOut()] },
    depth: 1,
    limit: 1,
    pagination: false,
    overrideAccess: false,
  })
  return docs[0] ? toArticleDetails(docs[0]) : null
})

export async function listedArticles(): Promise<{ slug: string; updatedAt: string }[]> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'articles',
    select: { slug: true, seo: { noIndex: true }, updatedAt: true },
    where: isOut(),
    sort: '-publishedAt',
    depth: 0,
    pagination: false,
    overrideAccess: false,
  })
  return docs.filter((doc) => doc.seo?.noIndex !== true).map(({ slug, updatedAt }) => ({ slug, updatedAt }))
}
