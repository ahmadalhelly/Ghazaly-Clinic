import type { ReactNode } from 'react'

import { Titled } from './Help'

type Props = {
  title: ReactNode
  help?: ReactNode
  /** A message the reader must see, such as a missing permission or search results. */
  lead?: ReactNode
  eyebrow?: ReactNode
  source?: ReactNode
}

export function Intro({ title, help, lead, eyebrow, source }: Props) {
  return (
    <div className="gz-intro">
      <div>
        {eyebrow && <p className="gz-eyebrow gz-muted">{eyebrow}</p>}
        <h1 className={eyebrow ? 'gz-hello' : undefined}>
          <Titled help={help}>{title}</Titled>
        </h1>
        {lead && <p>{lead}</p>}
      </div>
      {source && <span className="gz-source">{source}</span>}
    </div>
  )
}
