import type { ReactNode } from 'react'

import { Section, SectionHead } from '@/components/layout/Section/Section'
import { LinkLine } from '@/components/ui/LinkLine/LinkLine'
import type { Specialty } from '@/domain/procedure'

import { SpecialtyWheel } from './SpecialtyWheel'

type Props = {
  heading: { eyebrow?: string | null; title?: string | null; linkLabel?: string | null } | undefined
  specialties: Specialty[]
  whatsapp: string
  showSound: boolean
  extras?: Partial<Record<number, ReactNode>>
}

export function SpecialtiesSection({ heading, specialties, whatsapp, showSound, extras }: Props) {
  if (specialties.length === 0) return null
  return (
    <Section
      id="procedures"
      gap="clamp(28px, 4vw, 48px)"
      glows={[{ tone: 'warm', size: 700, style: { insetBlockStart: '10%', insetInlineEnd: '-10%' } }]}
    >
      <SectionHead
        eyebrow={heading?.eyebrow}
        title={heading?.title}
        aside={heading?.linkLabel && <LinkLine href="#procedures" data-toast="soon" label={heading.linkLabel} />}
      />
      <SpecialtyWheel specialties={specialties} whatsapp={whatsapp} showSound={showSound} extras={extras} />
    </Section>
  )
}
