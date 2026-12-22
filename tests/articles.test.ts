import { describe, expect, it } from 'vitest'

import { toArticleDetails } from '@/features/articles/article-details'
import { readingMinutes } from '@/lib/rich-text'
import type { Article, Media, Procedure } from '@/payload-types'
import { datePublication } from '@/payload/hooks/date-publication'

const bodyOf = (text: string): Article['body'] => ({
  root: {
    type: 'root',
    version: 1,
    direction: 'rtl',
    format: '',
    indent: 0,
    children: [{ type: 'paragraph', version: 1, children: [{ type: 'text', version: 1, text }] }],
  },
})

const article: Article = {
  id: 1,
  title: 'قبل العملية',
  slug: 'before-surgery',
  body: bodyOf('كلمة '.repeat(540)),
  publishedAt: '2026-12-21T22:30:00.000Z',
  updatedAt: '2026-12-22T00:00:00.000Z',
  createdAt: '2026-12-22T00:00:00.000Z',
}

const photo = (purpose: Media['purpose']) =>
  ({ id: 4, url: '/api/media/file/a.webp', width: 800, height: 600, mimeType: 'image/webp', alt: 'صورة', purpose }) as Media

type HookArgs = Parameters<typeof datePublication>[0]
const save = (data: Partial<Article>, originalDoc?: Article) => datePublication({ data, originalDoc } as HookArgs)

describe('article page', () => {
  it('shows the publish day in clinic time', () => {
    expect(toArticleDetails(article).date).toBe('2026-12-22')
  })

  it('never uses a before/after photo as the cover', () => {
    expect(toArticleDetails({ ...article, cover: photo('caseStudy') }).cover).toBeNull()
    expect(toArticleDetails({ ...article, cover: photo('site') }).cover?.src).toBe('/api/media/file/a.webp')
  })

  it('links a procedure only when the visitor can read it', () => {
    const procedure = { id: 7, slug: 'tummy-tuck', title: 'شد البطن', category: 3 } as Procedure
    expect(toArticleDetails({ ...article, procedure: 7 })).toMatchObject({ procedure: null, specialtyId: null })
    expect(toArticleDetails({ ...article, procedure })).toMatchObject({ procedure: { slug: 'tummy-tuck' }, specialtyId: 3 })
  })

  it('estimates the reading time', () => {
    expect(readingMinutes(article.body)).toBe(3)
    expect(readingMinutes(bodyOf(''))).toBe(1)
  })
})

describe('publish date', () => {
  it('is filled in on publishing and kept once written', async () => {
    expect(await save({ _status: 'published' })).toHaveProperty('publishedAt')
    expect(await save({ _status: 'draft' })).not.toHaveProperty('publishedAt')
    expect(await save({ _status: 'published' }, article)).not.toHaveProperty('publishedAt')
  })
})
