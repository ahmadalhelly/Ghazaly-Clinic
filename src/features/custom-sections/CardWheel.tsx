'use client'

import { useRef } from 'react'

import { RailDial } from '@/components/ui/Dial/RailDial'
import { Photo } from '@/components/ui/Photo/Photo'
import { railClass } from '@/components/ui/Rail/Rail'
import { RailArrows } from '@/components/ui/Rail/RailArrows'
import type { WheelCard } from '@/domain/custom-section'

import styles from './CustomSections.module.css'
import { SectionButton } from './SectionButton'

type Props = { cards: WheelCard[]; dial: boolean; showSound: boolean; label: string }

export function CardWheel({ cards, dial, showSound, label }: Props) {
  const rail = useRef<HTMLDivElement>(null)
  return (
    <div className={styles.wheel}>
      <div className={styles.arrows}>
        <RailArrows rail={rail} previousLabel="الكارت السابق" nextLabel="الكارت التالي" />
      </div>
      <div className={`${railClass({ centeredOnPhone: dial })} ${styles.rail}`} ref={rail}>
        {cards.map((card) => (
          <article key={card.id} className={`glass ${styles.card}`}>
            {card.photo && <Photo picture={card.photo} sizes="(min-width: 721px) 320px, 76vw" className={styles.cardPhoto} decorative />}
            <div className={styles.cardBody}>
              <h3>{card.title}</h3>
              {card.text && <p>{card.text}</p>}
              {card.action && <SectionButton action={card.action} small />}
            </div>
          </article>
        ))}
      </div>
      {dial && cards.length > 1 && (
        <RailDial rail={rail} labels={cards.map((card) => card.title)} label={label} showSound={showSound} layoutKey={String(cards.length)} />
      )}
    </div>
  )
}
