'use client'

import { useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useMemo, useRef, useState, useTransition, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { saveGlobalChanges, type GlobalChange } from '../actions/globals'
import { Icon } from '../shell/Icon'

type Stage = (change: GlobalChange, pristine: boolean) => void

const ScopeContext = createContext<Stage | null>(null)
const StagedContext = createContext<ReadonlyMap<string, GlobalChange>>(new Map())

type Commit = (slug: GlobalChange['slug'], path?: string) => Promise<{ ok: true } | { ok: false; error: string }>

const CommitContext = createContext<Commit | null>(null)

// Saves the unsaved edits of one global (or one field of it) right away, for keys that are saved and tested on the spot.
export function useCommit(): Commit | null {
  return useContext(CommitContext)
}

export function useStage(): Stage {
  const stage = useContext(ScopeContext)
  if (!stage) throw new Error('edit fields must sit inside <EditScope>')
  return stage
}

// Lets a preview show unsaved edits as they are typed.
export function useStagedValue<T>(slug: GlobalChange['slug'], path: string, saved: T): T | GlobalChange['value'] {
  const change = useContext(StagedContext).get(`${slug}:${path}`)
  return change ? change.value : saved
}

type Notice = { tone: 'ok' | 'danger'; text: string }

function countLabel(count: number): string {
  if (count === 1) return 'تعديل واحد'
  if (count === 2) return 'تعديلين'
  return `${count} تعديلات`
}

// Holds every unsaved edit on the page and saves them together from one floating bar.
export function EditScope({ drafts = false, children }: { drafts?: boolean; children: ReactNode }) {
  const router = useRouter()
  const staged = useRef(new Map<string, GlobalChange>())
  const [snapshot, setSnapshot] = useState<ReadonlyMap<string, GlobalChange>>(new Map())
  const count = snapshot.size
  const [generation, setGeneration] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [pending, startTransition] = useTransition()
  const noticeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const stage = useCallback<Stage>((change, pristine) => {
    const key = `${change.slug}:${change.path}`
    if (pristine) staged.current.delete(key)
    else staged.current.set(key, change)
    setSnapshot(new Map(staged.current))
    setError(null)
  }, [])

  const announce = (next: Notice) => {
    setNotice(next)
    clearTimeout(noticeTimer.current)
    noticeTimer.current = setTimeout(() => setNotice(null), 2600)
  }

  const discard = () => {
    staged.current.clear()
    setSnapshot(new Map())
    setError(null)
    setGeneration((value) => value + 1)
  }

  const save = (publish: boolean) =>
    startTransition(async () => {
      const result = await saveGlobalChanges({ changes: [...staged.current.values()], publish })
      if (!result.ok) {
        setError(result.error)
        return
      }
      staged.current.clear()
      setSnapshot(new Map())
      announce({ tone: 'ok', text: drafts && !publish ? 'اتحفظت مسودة' : 'اتحفظ واتنشر على الموقع' })
      router.refresh()
    })

  const value = useMemo(() => stage, [stage])

  const commit = useCallback<Commit>(
    async (slug, path) => {
      const picked = [...staged.current.entries()].filter(([, change]) => change.slug === slug && (path === undefined || change.path === path))
      if (picked.length === 0) return { ok: true }
      const result = await saveGlobalChanges({ changes: picked.map(([, change]) => change), publish: true })
      if (!result.ok) return result
      for (const [key] of picked) staged.current.delete(key)
      setSnapshot(new Map(staged.current))
      router.refresh()
      return { ok: true }
    },
    [router],
  )

  return (
    <ScopeContext.Provider value={value}>
      <CommitContext.Provider value={commit}>
        <StagedContext.Provider value={snapshot}>
          <div key={generation} className="gz-scope" data-staged={count > 0 || undefined}>
            {children}
          </div>
        </StagedContext.Provider>
      </CommitContext.Provider>
      {count > 0 &&
        createPortal(
          <div className="gz-publish gz-glass" role="region" aria-label="تعديلات مش محفوظة">
            <p>
              <span className="gz-num">{countLabel(count)}</span> مش محفوظة
              <small data-tone={error ? 'danger' : undefined} role={error ? 'alert' : undefined}>
                {error ?? (drafts ? 'المسودة مش بتظهر للزوار لحد ما تنشر' : 'هتظهر على الموقع أول ما تحفظ')}
              </small>
            </p>
            <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={discard} disabled={pending}>
              تراجع
            </button>
            {drafts && (
              <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={() => save(false)} disabled={pending}>
                احفظ مسودة
              </button>
            )}
            <button type="button" className="gz-btn gz-btn--book gz-btn--sm" onClick={() => save(true)} disabled={pending}>
              {pending ? 'بيتحفظ…' : drafts ? 'انشر' : 'احفظ'}
            </button>
          </div>,
          document.body,
        )}
      {notice &&
        createPortal(
          <div className="gz-toast gz-glass" role="status" data-tone={notice.tone}>
            <Icon name={notice.tone === 'ok' ? 'check' : 'alert'} />
            <span>{notice.text}</span>
          </div>,
          document.body,
        )}
    </ScopeContext.Provider>
  )
}
