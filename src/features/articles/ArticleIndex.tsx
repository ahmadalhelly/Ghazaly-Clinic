'use client'

import { useRef, useState } from 'react'

import { ALL, FilterChips, type Filter } from '@/components/ui/FilterChips/FilterChips'
import { railClass } from '@/components/ui/Rail/Rail'

import type { ArticleCard } from './article-details'
import styles from './ArticleIndex.module.css'
import { ArticleTile } from './ArticleTile'

type Props = { title: string; articles: ArticleCard[]; specialties: Filter[] }

// Phones swipe the articles sideways; larger screens lead with the newest one above a grid.
export function ArticleIndex({ title, articles, specialties }: Props) {
  const rail = useRef<HTMLDivElement>(null)
  const [filter, setFilter] = useState(ALL)
  const filters = specialties.filter(({ key }) => articles.some((article) => String(article.specialtyId) === key))
  const isShown = (article: ArticleCard) => filter === ALL || String(article.specialtyId) === filter
  const lead = articles.find(isShown)

  const pick = (key: string) => {
    setFilter(key)
    rail.current?.scrollTo({ left: 0 })
  }

  return (
    <div className={`wrap ${styles.page}`}>
      <h1>{title}</h1>
      {articles.length === 0 && <p className={styles.empty}>أول مقال بيتجهز، وهتلاقيه هنا أول ما ينزل.</p>}
      <FilterChips label="تصفية المقالات" filters={filters} active={filter} onPick={pick} />
      {articles.length > 0 && (
        <div className={`${railClass({ centeredOnPhone: true })} ${styles.grid}`} ref={rail}>
          {articles.map((article) => (
            <ArticleTile
              key={article.id}
              article={article}
              tag={specialties.find(({ key }) => key === String(article.specialtyId))?.label}
              hidden={!isShown(article)}
              lead={article === lead}
            />
          ))}
        </div>
      )}
    </div>
  )
}
