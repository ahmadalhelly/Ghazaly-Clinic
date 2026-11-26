import type { ReactNode } from 'react'

type Props = {
  title: ReactNode
  lead?: ReactNode
  eyebrow?: ReactNode
  source?: ReactNode
}

export function Intro({ title, lead, eyebrow, source }: Props) {
  return (
    <div className="gz-intro">
      <div>
        {eyebrow && <p className="gz-eyebrow gz-muted">{eyebrow}</p>}
        <h1 className={eyebrow ? 'gz-hello' : undefined}>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {source && <span className="gz-source">{source}</span>}
    </div>
  )
}
