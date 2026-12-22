import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ArticleRail } from '@/features/articles/ArticleRail'
import { ArticleView } from '@/features/articles/ArticleView'
import { loadArticle, loadArticles } from '@/features/articles/load-articles'
import { pageMetadata } from '@/lib/seo'

import { loadChrome } from '../../load-chrome'

const MORE_LIMIT = 6

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await loadArticle((await params).slug)
  if (!article) return {}
  return pageMetadata({
    path: `/articles/${article.slug}`,
    title: article.title,
    exactTitle: article.seo.title,
    description: article.seo.description || article.excerpt,
    image: article.seo.image ?? article.cover,
    noIndex: article.seo.noIndex,
  })
}

export default async function ArticlePage({ params }: Props) {
  const article = await loadArticle((await params).slug)
  if (!article) notFound()
  const [articles, { specialties }] = await Promise.all([loadArticles(), loadChrome()])
  const others = articles.filter((entry) => entry.id !== article.id)
  const isClose = (entry: (typeof others)[number]) => article.specialtyId !== null && entry.specialtyId === article.specialtyId
  const more = [...others.filter(isClose), ...others.filter((entry) => !isClose(entry))].slice(0, MORE_LIMIT)

  return (
    <>
      <ArticleView article={article} specialty={specialties.find((entry) => entry.id === article.specialtyId)?.name ?? ''} />
      <ArticleRail title="اقرا كمان" articles={more} />
    </>
  )
}
