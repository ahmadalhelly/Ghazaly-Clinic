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

// Closed by default: for cards worth a look now and then, so the page stays short.
export function FoldCard({ title, sub, span, children }: Pick<Props, 'title' | 'sub' | 'span' | 'children'>) {
  const classes = ['gz-card', 'gz-fold', span && `gz-span-${span}`].filter(Boolean).join(' ')
  return (
    <details className={classes}>
      <summary className="gz-card-head">
        <div>
          {title && <h2>{title}</h2>}
          {sub && <p>{sub}</p>}
        </div>
        <span className="gz-fold__mark" aria-hidden="true" />
      </summary>
      {children}
    </details>
  )
}
