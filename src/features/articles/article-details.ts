import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'

import type { Picture } from '@/domain/media'
import { toCairoDate } from '@/lib/dates'
import { sitePhoto } from '@/lib/media'
import { readingMinutes, writtenBody } from '@/lib/rich-text'
import type { Article } from '@/payload-types'

export type ArticleCard = {
  id: number
  slug: string
  title: string
  excerpt: string
  cover: Picture | null
  /** YYYY-MM-DD in clinic time. */
  date: string
  specialtyId: number | null
  procedureId: number | null
}

export type ArticleDetails = ArticleCard & {
  minutes: number
  body: SerializedEditorState | null
  procedure: { slug: string; title: string; summary: string } | null
  seo: { title: string; description: string; image: Picture | null; noIndex: boolean }
}

type CardFields = Pick<Article, 'id' | 'slug' | 'title' | 'excerpt' | 'cover' | 'procedure' | 'publishedAt' | 'updatedAt'>

// A procedure the visitor may not read, such as a draft, stays an id and is treated as no link.
const procedureOf = (doc: Pick<Article, 'procedure'>) => (typeof doc.procedure === 'object' ? doc.procedure : null)

export function toArticleCard(doc: CardFields): ArticleCard {
  const procedure = procedureOf(doc)
  const category = procedure?.category
  return {
    id: doc.id,
    slug: doc.slug,
    title: doc.title,
    excerpt: doc.excerpt?.trim() ?? '',
    cover: sitePhoto(doc.cover),
    date: toCairoDate(new Date(doc.publishedAt ?? doc.updatedAt)),
    specialtyId: (typeof category === 'object' ? category.id : category) ?? null,
    procedureId: procedure?.id ?? null,
  }
}

export function toArticleDetails(doc: Article): ArticleDetails {
  const procedure = procedureOf(doc)
  return {
    ...toArticleCard(doc),
    minutes: readingMinutes(doc.body),
    body: writtenBody(doc.body),
    procedure: procedure && { slug: procedure.slug, title: procedure.title, summary: procedure.summary?.trim() ?? '' },
    seo: {
      title: doc.seo?.title ?? '',
      description: doc.seo?.description ?? '',
      image: sitePhoto(doc.seo?.image),
      noIndex: doc.seo?.noIndex === true,
    },
  }
}
