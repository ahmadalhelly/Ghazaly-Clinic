'use client'

import { Icon } from '../shell/Icon'

export function ClientSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className="gz-search gz-search--page">
      <Icon name="search" />
      <input
        type="search"
        value={value}
        maxLength={80}
        placeholder="ابحث باسم العميل أو رقمه"
        aria-label="ابحث عن عميل"
        enterKeyHint="search"
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}
