import type { ReactNode } from 'react'

import { Titled } from './Help'

export type Span = 4 | 5 | 6 | 7 | 8 | 12

type Props = {
  title?: ReactNode
  help?: ReactNode
  /** Short facts about what the card shows (period, source), kept visible. */
  meta?: ReactNode
  action?: ReactNode
  span?: Span
  id?: string
  className?: string
  children: ReactNode
}

export function Card({ title, help, meta, action, span, id, className, children }: Props) {
  const classes = ['gz-card', span && `gz-span-${span}`, className].filter(Boolean).join(' ')
  return (
    <section id={id} className={classes}>
      {(title || action) && (
        <header className="gz-card-head">
          <div>
            {title && (
              <h2>
                <Titled help={help}>{title}</Titled>
              </h2>
            )}
            {meta && <p>{meta}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

// Closed by default: for cards worth a look now and then, so the page stays short.
export function FoldCard({ title, meta, span, children }: Pick<Props, 'title' | 'meta' | 'span' | 'children'>) {
  const classes = ['gz-card', 'gz-fold', span && `gz-span-${span}`].filter(Boolean).join(' ')
  return (
    <details className={classes}>
      <summary className="gz-card-head">
        <div>
          {title && <h2>{title}</h2>}
          {meta && <p>{meta}</p>}
        </div>
        <span className="gz-fold__mark" aria-hidden="true" />
      </summary>
      {children}
    </details>
  )
}
