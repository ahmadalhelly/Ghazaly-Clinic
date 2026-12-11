'use client'

import { useState, useTransition } from 'react'

import { testConnection, type ConnectionTest as Result, type TestableService } from '../actions/integrations'
import { useCommit } from '../edit/EditScope'

export function ConnectionTest({ service }: { service: TestableService }) {
  const [result, setResult] = useState<Result | null>(null)
  const [pending, startTransition] = useTransition()
  const commit = useCommit()

  // Keys typed but not saved yet are saved first, so the test always checks what was just entered.
  const run = () =>
    startTransition(async () => {
      const saved = commit ? await commit('integrations') : { ok: true as const }
      setResult(saved.ok ? await testConnection(service) : { ok: false, detail: saved.error })
    })

  return (
    <>
      <button
        type="button"
        className="gz-btn gz-btn--ghost gz-btn--sm"
        disabled={pending}
        onClick={run}
      >
        {pending ? 'بيختبر…' : 'اختبر'}
      </button>
      {result && (
        <small className="gz-test" data-tone={result.ok ? 'ok' : 'danger'} role="status">
          {result.detail}
        </small>
      )}
    </>
  )
}
