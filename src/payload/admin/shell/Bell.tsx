'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { loadBell, markAllRead, type BellAlert, type BellState } from '../actions/alerts'
import { Icon } from './Icon'

const REFRESH_MS = 15_000
const TOAST_MS = 6_000

const timeFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  day: 'numeric',
  month: 'long',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Africa/Cairo',
})

export function Bell() {
  const [state, setState] = useState<BellState>({ unread: 0, alerts: [] })
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  const [fresh, setFresh] = useState<BellAlert | null>(null)
  const newestSeen = useRef<number | null>(null)

  const refresh = useCallback(() => {
    loadBell().then(
      (next) => {
        const top = next.alerts[0]
        if (top && newestSeen.current !== null && top.id > newestSeen.current && !top.read) setFresh(top)
        if (top) newestSeen.current = Math.max(newestSeen.current ?? 0, top.id)
        else newestSeen.current ??= 0
        setState(next)
      },
      () => undefined,
    )
  }, [])

  useEffect(() => {
    if (!fresh) return
    const timer = setTimeout(() => setFresh(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [fresh])

  // Checks quietly while the tab is in front, and at once when the team member comes back to it.
  useEffect(() => {
    refresh()
    const timer = setInterval(() => document.visibilityState === 'visible' && refresh(), REFRESH_MS)
    const onReturn = () => document.visibilityState === 'visible' && refresh()
    document.addEventListener('visibilitychange', onReturn)
    window.addEventListener('focus', onReturn)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onReturn)
      window.removeEventListener('focus', onReturn)
    }
  }, [refresh])

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  // Opening the list counts as reading it; the new ones keep their highlight until the next open.
  function toggle() {
    const opening = !open
    setOpen(opening)
    if (!opening || state.unread === 0) return
    setState((current) => ({ ...current, unread: 0 }))
    markAllRead().then(
      (read) => setState((current) => ({ unread: read.unread, alerts: current.alerts })),
      () => undefined,
    )
  }

  const label = state.unread > 0 ? `التنبيهات، ${state.unread} جديد` : 'التنبيهات'

  return (
    <div className="gz-bell" ref={box}>
      <button type="button" className="gz-icon-btn" onClick={toggle} aria-label={label} title={label} aria-expanded={open}>
        <Icon name="bell" />
        {state.unread > 0 && <span className="gz-bell__count">{state.unread > 9 ? '9+' : state.unread}</span>}
      </button>
      {fresh && !open && (
        <a className="gz-toast gz-glass gz-bell__toast" role="status" href={fresh.link ?? '#'} onClick={() => setFresh(null)}>
          <Icon name="bell" />
          <span>{fresh.title}</span>
        </a>
      )}
      {open && (
        <div className="gz-bell__panel" role="dialog" aria-label="التنبيهات">
          <header>
            <b>التنبيهات</b>
          </header>
          {state.alerts.length === 0 ? (
            <p className="gz-muted">مفيش تنبيهات لسه.</p>
          ) : (
            <ul>
              {state.alerts.map((alert) => (
                <li key={alert.id} data-unread={!alert.read || undefined}>
                  <a href={alert.link ?? '#'}>
                    <span>{alert.title}</span>
                    <small>{timeFormat.format(new Date(alert.at))}</small>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
