'use client'

import { useState } from 'react'

export function CopyLink({ link, label = 'انسخ الرابط' }: { link: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return (
    <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={copy}>
      {copied ? 'اتنسخ' : label}
    </button>
  )
}
