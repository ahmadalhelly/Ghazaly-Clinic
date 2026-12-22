import type { Metadata } from 'next'

import { ArticleIndex } from '@/features/articles/ArticleIndex'
import { loadArticles } from '@/features/articles/load-articles'
import { pageMetadata } from '@/lib/seo'

import { loadChrome } from '../load-chrome'

export async function generateMetadata(): Promise<Metadata> {
  const articles = await loadArticles()
  return pageMetadata({
    path: '/articles',
    title: 'المقالات',
    description: 'مقالات عيادة د. محمد الغزالي عن عمليات التجميل: التحضير، فترة النقاهة، والأسئلة اللي بتتسأل قبل الكشف.',
    noIndex: articles.length === 0,
  })
}

export default async function ArticlesPage() {
  const [articles, { specialties }] = await Promise.all([loadArticles(), loadChrome()])
  return (
    <ArticleIndex
      title="اقرا قبل ما تقرر."
      articles={articles}
      specialties={specialties.map((specialty) => ({ key: String(specialty.id), label: specialty.name }))}
    />
  )
}
