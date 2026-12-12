'use client'

import { useState, useTransition } from 'react'

import { createPasswordResetLink, type ResetLinkResult } from '../actions/security'
import { CopyLink } from './CopyLink'

export function ResetLinkButton({ memberId }: { memberId: number }) {
  const [result, setResult] = useState<ResetLinkResult | null>(null)
  const [pending, startTransition] = useTransition()

  const create = () => startTransition(async () => setResult(await createPasswordResetLink(memberId)))

  if (result && 'link' in result) {
    return (
      <div className="gz-reset-link">
        <CopyLink link={result.link} label="انسخ رابط كلمة السر" />
        <small>ابعته له واتساب. شغال ساعتين ولمرة واحدة.</small>
      </div>
    )
  }
  return (
    <div className="gz-reset-link">
      <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={create} disabled={pending}>
        {pending ? 'لحظة…' : 'رابط كلمة سر جديدة'}
      </button>
      {result && <small className="gz-reset-link__error">{result.error}</small>}
    </div>
  )
}
