'use client'

import { useState } from 'react'

type Props = { siteUrl: string; pages: { path: string; label: string }[] }

const SLUG = /[^a-z0-9-]+/g
const clean = (value: string) => value.toLowerCase().trim().replace(/\s+/g, '-').replace(SLUG, '')

export function UtmBuilder({ siteUrl, pages }: Props) {
  const [path, setPath] = useState(pages[0]?.path ?? '/')
  const [source, setSource] = useState('facebook')
  const [campaign, setCampaign] = useState('')
  const [content, setContent] = useState('')
  const [copied, setCopied] = useState(false)

  const url = new URL(path, siteUrl)
  for (const [key, value] of [
    ['utm_source', source],
    ['utm_campaign', campaign],
    ['utm_content', content],
  ] as const) {
    if (clean(value)) url.searchParams.set(key, clean(value))
  }
  const link = url.toString()

  const copy = async () => {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <>
      <div className="gz-fields">
        <label className="gz-field">
          <span>الصفحة</span>
          <select value={path} onChange={(event) => setPath(event.target.value)}>
            {pages.map((page) => (
              <option key={page.path} value={page.path}>
                {page.label}
              </option>
            ))}
          </select>
        </label>
        <label className="gz-field">
          <span>المصدر</span>
          <input dir="ltr" value={source} onChange={(event) => setSource(event.target.value)} maxLength={40} />
        </label>
        <label className="gz-field">
          <span>الحملة</span>
          <input dir="ltr" value={campaign} placeholder="vaser-nov" onChange={(event) => setCampaign(event.target.value)} maxLength={60} />
        </label>
        <label className="gz-field">
          <span>الإعلان</span>
          <input dir="ltr" value={content} placeholder="reel-1" onChange={(event) => setContent(event.target.value)} maxLength={60} />
        </label>
      </div>
      <div className="gz-item gz-add">
        <small className="gz-grow gz-ltr">{link}</small>
        <button type="button" className="gz-btn gz-btn--sm" onClick={copy}>
          {copied ? 'اتنسخ' : 'انسخ'}
        </button>
      </div>
    </>
  )
}
