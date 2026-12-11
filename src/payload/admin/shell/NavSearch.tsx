'use client'

import { useRouter } from 'next/navigation'

import { normalizeText } from '../text-search'
import { Icon } from './Icon'
import type { NavLink } from './nav-model'

type Hit = { href: string; label: string; group: string; matched: string | null }

const RESULTS = 8

function findPages(links: NavLink[], query: string): Hit[] {
  const wanted = normalizeText(query)
  if (!wanted) return []
  return links
    .flatMap((link) =>
      link.tabs.flatMap((tab): Hit[] => {
        if (normalizeText(tab.label).includes(wanted)) return [{ href: tab.href, label: tab.label, group: link.label, matched: null }]
        const keyword = tab.keywords.find((word) => normalizeText(word).includes(wanted))
        return keyword ? [{ href: tab.href, label: tab.label, group: link.label, matched: keyword }] : []
      }),
    )
    .slice(0, RESULTS)
}

export function NavSearch({ links, query, onQuery }: { links: NavLink[]; query: string; onQuery: (query: string) => void }) {
  const router = useRouter()
  const hits = findPages(links, query)

  return (
    <>
      <form
        className="gz-search"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          if (hits[0]) router.push(hits[0].href)
        }}
      >
        <Icon name="search" />
        <input
          type="search"
          value={query}
          maxLength={60}
          placeholder="ابحث في الإعدادات والصفحات"
          aria-label="ابحث في الإعدادات والصفحات"
          enterKeyHint="go"
          onChange={(event) => onQuery(event.target.value)}
        />
      </form>
      {query.trim() && (
        <ul className="gz-rail__hits">
          {hits.length === 0 ? (
            <li className="gz-muted">مفيش إعداد بالاسم ده</li>
          ) : (
            hits.map((hit) => (
              <li key={`${hit.href}-${hit.matched ?? ''}`}>
                <a className="gz-rail__link" href={hit.href}>
                  <span>
                    <b>{hit.matched ?? hit.label}</b>
                    <small>{hit.matched ? `${hit.group} · ${hit.label}` : hit.group}</small>
                  </span>
                </a>
              </li>
            ))
          )}
        </ul>
      )}
    </>
  )
}
