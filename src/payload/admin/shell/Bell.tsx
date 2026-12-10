'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { loadBell, markAllRead, type BellState } from '../actions/alerts'
import { Icon } from './Icon'

const REFRESH_MS = 60_000

const timeFormat = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' })

export function Bell() {
  const [state, setState] = useState<BellState>({ unread: 0, alerts: [] })
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  const refresh = useCallback(() => {
    loadBell().then(setState, () => undefined)
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(refresh, REFRESH_MS)
    return () => clearInterval(timer)
  }, [refresh])

  useEffect(() => {
    if (!open) return
    const close = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const label = state.unread > 0 ? `التنبيهات، ${state.unread} جديد` : 'التنبيهات'

  return (
    <div className="gz-bell" ref={box}>
      <button type="button" className="gz-icon-btn" onClick={() => setOpen(!open)} aria-label={label} title={label} aria-expanded={open}>
        <Icon name="bell" />
        {state.unread > 0 && <span className="gz-bell__count">{state.unread > 9 ? '9+' : state.unread}</span>}
      </button>
      {open && (
        <div className="gz-bell__panel" role="dialog" aria-label="التنبيهات">
          <header>
            <b>التنبيهات</b>
            {state.unread > 0 && (
              <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={() => markAllRead().then(setState, () => undefined)}>
                علّم الكل كمقروء
              </button>
            )}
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
