import { SectionHead } from '@/components/layout/Section/Section'
import { LinkLine } from '@/components/ui/LinkLine/LinkLine'
import { railClass } from '@/components/ui/Rail/Rail'

import type { ArticleCard } from './article-details'
import styles from './ArticleRail.module.css'
import { ArticleTile } from './ArticleTile'

export function ArticleRail({ title, articles }: { title: string; articles: ArticleCard[] }) {
  if (articles.length === 0) return null
  return (
    <section className={`wrap ${styles.section}`} aria-label={title}>
      <SectionHead title={title} aside={<LinkLine href="/articles" label="كل المقالات" />} />
      <div className={`${railClass()} ${styles.rail}`}>
        {articles.map((article) => (
          <ArticleTile key={article.id} article={article} />
        ))}
      </div>
    </section>
  )
}
