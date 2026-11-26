import type { ReactNode } from 'react'

export type Span = 4 | 5 | 6 | 7 | 8 | 12

type Props = {
  title?: ReactNode
  sub?: ReactNode
  action?: ReactNode
  span?: Span
  id?: string
  className?: string
  children: ReactNode
}

export function Card({ title, sub, action, span, id, className, children }: Props) {
  const classes = ['gz-card', span && `gz-span-${span}`, className].filter(Boolean).join(' ')
  return (
    <section id={id} className={classes}>
      {(title || action) && (
        <header className="gz-card-head">
          <div>
            {title && <h2>{title}</h2>}
            {sub && <p>{sub}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}
