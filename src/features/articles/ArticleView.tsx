import Link from 'next/link'

import { Button } from '@/components/ui/Button/Button'
import { LinkLine } from '@/components/ui/LinkLine/LinkLine'
import { Photo } from '@/components/ui/Photo/Photo'
import { Prose } from '@/components/ui/Prose/Prose'

import type { ArticleDetails } from './article-details'
import { ArticleDate } from './ArticleDate'
import styles from './ArticleView.module.css'

const MINUTES = new Intl.PluralRules('ar-EG')

function readingTime(minutes: number): string {
  if (minutes === 1) return 'قراءة دقيقة'
  if (minutes === 2) return 'قراءة دقيقتين'
  return `قراءة ${minutes} ${MINUTES.select(minutes) === 'few' ? 'دقايق' : 'دقيقة'}`
}

type Props = { article: ArticleDetails; specialty: string }

export function ArticleView({ article, specialty }: Props) {
  const { procedure } = article
  return (
    <article className={`wrap ${styles.page}`}>
      <header className={styles.head}>
        <nav aria-label="مكانك في الموقع">
          <ol className={styles.trail}>
            <li>
              <Link href="/">الرئيسية</Link>
            </li>
            <li>
              <Link href="/articles">المقالات</Link>
            </li>
            {specialty && <li>{specialty}</li>}
          </ol>
        </nav>
        <h1>{article.title}</h1>
        {article.excerpt && <p>{article.excerpt}</p>}
        <div className={styles.meta}>
          <ArticleDate date={article.date} />
          <span>{readingTime(article.minutes)}</span>
        </div>
      </header>
      {article.cover && (
        <div className={styles.cover}>
          <Photo picture={article.cover} sizes="(min-width: 1281px) 1200px, 100vw" className={styles.photo} priority />
        </div>
      )}
      <div className={styles.columns}>
        <div>{article.body && <Prose body={article.body} />}</div>
        <aside className={`glass ${styles.card}`} aria-label="احجز كشف">
          <h2>{procedure ? procedure.title : 'عندك سؤال عن حالتك؟'}</h2>
          <p>{procedure?.summary || 'المقال معلومات عامة، والكشف هو اللي بيحدد المناسب لحالتك.'}</p>
          <Button
            variant="book"
            label="احجز كشف"
            data-book=""
            data-book-procedure={procedure ? [procedure.title, specialty && `(${specialty})`].filter(Boolean).join(' ') : undefined}
          />
          {procedure && <LinkLine href={`/procedures/${procedure.slug}`} label="تفاصيل العملية" />}
        </aside>
      </div>
    </article>
  )
}
