import { Section, SectionHead } from '@/components/layout/Section/Section'
import { Photo } from '@/components/ui/Photo/Photo'
import type { CustomSection, SectionBlock } from '@/domain/custom-section'

import { CardWheel } from './CardWheel'
import styles from './CustomSections.module.css'
import { SectionButton } from './SectionButton'

type Props = { section: CustomSection; showSound: boolean }

function Block({ block, label, showSound }: { block: SectionBlock; label: string; showSound: boolean }) {
  if (block.kind === 'wheel') return <CardWheel cards={block.cards} dial={block.dial} showSound={showSound} label={label} />
  if (block.kind === 'text') {
    return (
      <div className={styles.text}>
        <p>{block.text}</p>
        {block.action && <SectionButton action={block.action} />}
      </div>
    )
  }
  return (
    <div className={styles.split} data-side={block.photoSide}>
      <Photo picture={block.photo} sizes="(min-width: 901px) 45vw, 100vw" className={styles.splitPhoto} decorative />
      <div className={styles.text}>
        <p>{block.text}</p>
        {block.action && <SectionButton action={block.action} />}
      </div>
    </div>
  )
}

export function CustomSectionView({ section, showSound }: Props) {
  if (section.blocks.length === 0) return null
  return (
    <Section id={`section-${section.id}`} label={section.title || undefined} gap="clamp(22px, 3vw, 36px)">
      {(section.eyebrow || section.title) && <SectionHead eyebrow={section.eyebrow} title={section.title} />}
      {section.blocks.map((block) => (
        <Block key={block.id} block={block} label={section.title || 'اختار'} showSound={showSound} />
      ))}
    </Section>
  )
}

export function PageTitle({ title, text }: { title: string; text: string }) {
  return (
    <header className={`wrap ${styles.pageHead}`}>
      <h1>{title}</h1>
      {text && <p>{text}</p>}
    </header>
  )
}
