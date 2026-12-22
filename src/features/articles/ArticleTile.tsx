import Link from 'next/link'

import { Photo } from '@/components/ui/Photo/Photo'

import type { ArticleCard } from './article-details'
import { ArticleDate } from './ArticleDate'
import styles from './ArticleTile.module.css'

type Props = { article: ArticleCard; tag?: string; hidden?: boolean; lead?: boolean }

export function ArticleTile({ article, tag, hidden, lead }: Props) {
  return (
    <Link href={`/articles/${article.slug}`} className={`glass ${styles.tile}`} hidden={hidden} data-lead={lead ? '' : undefined}>
      <span className={styles.cover}>
        {article.cover && (
          <Photo
            picture={article.cover}
            sizes={`(min-width: 1001px) ${lead ? 760 : 400}px, (min-width: 721px) 46vw, 80vw`}
            className={styles.photo}
            priority={lead}
            decorative
          />
        )}
      </span>
      <span className={styles.copy}>
        <span className={styles.meta}>
          {tag && <span>{tag}</span>}
          <ArticleDate date={article.date} />
        </span>
        <span className={styles.title}>{article.title}</span>
        {article.excerpt && <span className={styles.excerpt}>{article.excerpt}</span>}
      </span>
    </Link>
  )
}
