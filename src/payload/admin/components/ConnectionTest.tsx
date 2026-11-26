'use client'

import { useState, useTransition } from 'react'

import { testConnection, type ConnectionTest as Result, type TestableService } from '../actions/integrations'

export function ConnectionTest({ service }: { service: TestableService }) {
  const [result, setResult] = useState<Result | null>(null)
  const [pending, startTransition] = useTransition()
  return (
    <>
      <button
        type="button"
        className="gz-btn gz-btn--ghost gz-btn--sm"
        disabled={pending}
        onClick={() => startTransition(async () => setResult(await testConnection(service)))}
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
