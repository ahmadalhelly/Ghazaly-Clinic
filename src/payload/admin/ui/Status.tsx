import type { ReactNode } from 'react'

export type Tone = 'ok' | 'warn' | 'danger' | 'info' | 'gold' | 'neutral'

export function Pill({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className="gz-pill" data-tone={tone}>
      {children}
    </span>
  )
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="gz-tag">{children}</span>
}

export function Avatar({ name, photo }: { name: string; photo?: string | null }) {
  return (
    <span className="gz-avatar" aria-hidden="true">
      {photo ? <img src={photo} alt="" loading="lazy" decoding="async" /> : name.trim().charAt(0) || '؟'}
    </span>
  )
}

export function Empty({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <div className="gz-empty">
      <b>{title}</b>
      {children}
    </div>
  )
}
