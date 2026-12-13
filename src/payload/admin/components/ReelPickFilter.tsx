'use client'

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'

import { matchesReelFilter, type ReelFilter } from '@/features/reels/reel-filter'
import type { ReelPlatform } from '@/lib/social/platforms'
import { Select } from '../ui/Select'
import { DateField } from './DateField'

type Props = { initial: ReelFilter; total: number }

const PARAM: Record<keyof ReelFilter, string> = { query: 'find', platform: 'platform', from: 'from', to: 'to' }

function isPlatform(value: string | undefined): value is ReelPlatform {
  return value === 'facebook' || value === 'instagram'
}

// Filters the reels already on the page as the user types, and keeps the choice in the address for reloads and previews.
export function ReelPickFilter({ initial, total }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const [filter, setFilter] = useState<ReelFilter>(initial)
  const [shown, setShown] = useState(total)

  useEffect(() => {
    const form = root.current?.closest('form')
    if (!form) return
    let count = 0
    for (const item of form.querySelectorAll<HTMLElement>('[data-reel]')) {
      const { platform, day = '', text = '' } = item.dataset
      const match = isPlatform(platform) && matchesReelFilter({ platform, day, text }, filter)
      item.hidden = !match
      if (match) count += 1
      const box = item.querySelector<HTMLInputElement>('input[type="checkbox"]')
      if (!match && box) box.checked = false
    }
    setShown(count)

    const url = new URL(window.location.href)
    for (const [key, name] of Object.entries(PARAM) as [keyof ReelFilter, string][]) {
      const value = filter[key]?.trim()
      if (value) url.searchParams.set(name, value)
      else url.searchParams.delete(name)
    }
    url.searchParams.delete('preview')
    window.history.replaceState(null, '', url)
    for (const link of form.querySelectorAll<HTMLAnchorElement>('a[data-preview]')) {
      const target = new URL(url)
      target.searchParams.set('preview', link.dataset.preview ?? '')
      link.href = `${target.pathname}${target.search}`
    }
  }, [filter])

  const set = (key: keyof ReelFilter) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = event.currentTarget.value
    setFilter((current) => ({ ...current, [key]: value || undefined }))
  }

  const keepForm = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter') event.preventDefault()
  }

  return (
    <div ref={root} className="gz-reel-filter" onKeyDown={keepForm}>
      <label className="gz-field">
        <span>بحث</span>
        <input type="search" value={filter.query ?? ''} onChange={set('query')} placeholder="كلمة من الكابشن" maxLength={80} />
      </label>
      <label className="gz-field">
        <span>المنصة</span>
        <Select
          value={filter.platform ?? ''}
          title="المنصة"
          options={[
            { value: '', label: 'الكل' },
            { value: 'facebook', label: 'فيسبوك' },
            { value: 'instagram', label: 'إنستجرام' },
          ]}
          onChange={(value) => setFilter((current) => ({ ...current, platform: (value || undefined) as ReelFilter['platform'] }))}
        />
      </label>
      <DateField
        label="من"
        value={filter.from ?? ''}
        max={filter.to}
        onChange={(day) => setFilter((current) => ({ ...current, from: day || undefined }))}
      />
      <DateField
        label="لحد"
        value={filter.to ?? ''}
        min={filter.from}
        onChange={(day) => setFilter((current) => ({ ...current, to: day || undefined }))}
      />
      <output className="gz-reel-filter__count" aria-live="polite">
        {shown === 0 ? 'مفيش ريلز بالفلتر ده' : `${shown} من ${total} ريل`}
      </output>
    </div>
  )
}
