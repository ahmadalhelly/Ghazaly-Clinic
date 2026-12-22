import type { CollectionBeforeChangeHook } from 'payload'

import type { Article } from '@/payload-types'

// Articles are listed newest first by this date, so a published one always carries it.
export const datePublication: CollectionBeforeChangeHook<Article> = ({ data, originalDoc }) => {
  const publishedAt = data.publishedAt === undefined ? originalDoc?.publishedAt : data.publishedAt
  return data._status === 'published' && !publishedAt ? { ...data, publishedAt: new Date().toISOString() } : data
}
