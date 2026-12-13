'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

// Re-reads the server data in place: the page, its scroll and anything typed stay as they are.
export function RefreshButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <button
      type="button"
      className="gz-btn gz-btn--ghost gz-btn--sm"
      disabled={pending}
      aria-busy={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {pending ? pendingLabel : label}
    </button>
  )
}
