import type { ReactNode } from 'react'

import type { Connection } from '../../data/integrations'
import { BrandMark } from '../../ui/BrandMark'
import { Titled } from '../../ui/Help'
import type { BrandName } from '../../ui/brand-marks'
import { Pill, type Tone } from '../../ui/Status'

export type State = Connection | 'later'

const STATE_LABEL: Record<State, { label: string; tone: Tone }> = {
  ok: { label: 'متصل', tone: 'ok' },
  warn: { label: 'محتاج انتباه', tone: 'warn' },
  off: { label: 'مش متصل', tone: 'neutral' },
  later: { label: 'المرحلة 2', tone: 'info' },
}

type CardProps = {
  logo: BrandName | BrandName[] | { text: string }
  name: string
  group: string
  state: State
  text: string
  detail: ReactNode
  action?: ReactNode
  children?: ReactNode
  open?: boolean
}

function Logo({ logo, name }: { logo: CardProps['logo']; name: string }) {
  if (typeof logo === 'object' && 'text' in logo) {
    return (
      <span className="gz-int-logo gz-ltr" aria-hidden="true">
        {logo.text}
      </span>
    )
  }
  const brands = Array.isArray(logo) ? logo : [logo]
  return (
    <span className="gz-int-logos">
      {brands.map((brand) => (
        <BrandMark key={brand} brand={brand} label={name} />
      ))}
    </span>
  )
}

export function IntegrationCard({ logo, name, group, state, text, detail, action, children, open }: CardProps) {
  const { label, tone } = STATE_LABEL[state]
  return (
    <section className="gz-int gz-glass">
      <div className="gz-int-top">
        <Logo logo={logo} name={name} />
        <div>
          <b>
            <Titled help={text}>{name}</Titled>
          </b>
          <small>{group}</small>
        </div>
        <Pill tone={tone}>{label}</Pill>
      </div>
      {children && (
        <details open={open}>
          <summary>{state === 'off' ? 'اربط' : 'المفاتيح'}</summary>
          <div className="gz-fields">{children}</div>
        </details>
      )}
      <div className="gz-int-foot">
        <span>{detail}</span>
        {action}
      </div>
    </section>
  )
}
