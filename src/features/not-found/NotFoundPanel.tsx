'use client'

import { useRef, useState, type PointerEvent } from 'react'

import { Button } from '@/components/ui/Button/Button'

import type { GuideAction, GuideTopic } from './guide-topics'
import styles from './NotFound.module.css'

type Props = { topics: GuideTopic[] }

function ActionButton({ action }: { action: GuideAction }) {
  if (action.kind === 'book') return <Button variant="book" small label={action.label} data-book="" data-book-procedure={action.procedure ?? ''} />
  if (action.kind === 'noor') return <Button variant="book" small label={action.label} data-noor="" />
  return <Button variant="book" small label={action.label} href={action.href} />
}

export function NotFoundPanel({ topics }: Props) {
  const [pickedId, setPickedId] = useState<string | null>(null)
  const mirror = useRef<HTMLDivElement>(null)
  const frame = useRef(0)
  const picked = topics.find((topic) => topic.id === pickedId) ?? null

  function follow(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return
    const { clientX, clientY } = event
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const box = mirror.current?.getBoundingClientRect()
      if (!box || !mirror.current) return
      mirror.current.style.setProperty('--glow-x', `${clientX - box.left}px`)
      mirror.current.style.setProperty('--glow-y', `${clientY - box.top}px`)
    })
  }

  return (
    <section className={styles.page} aria-labelledby="lostTitle">
      <div className={styles.orbs} aria-hidden="true" />
      <div ref={mirror} className={`glass-strong ${styles.mirror}`} onPointerMove={follow}>
        <span className={styles.glow} aria-hidden="true" />
        <p className={`serif ltr ${styles.numeral}`} aria-hidden="true">
          404
        </p>
        <h1 id="lostTitle" className={styles.title}>
          <span className={styles.phrase}>الصفحة دي مش هنا…</span> <span className={styles.phrase}>بس إحنا هنا</span>
        </h1>
        <p className={styles.lead}>يمكن الرابط اتغيّر أو اتكتب غلط. قول لنور بتدوّر على إيه، أو احجز استشارتك على طول.</p>

        <div className={styles.guide}>
          <div className={styles.line}>
            <span className={`serif ${styles.avatar}`} aria-hidden="true">
              N
            </span>
            <p className={styles.bubble}>أهلًا، أنا نور. بتدوّر على إيه؟</p>
          </div>
          <div aria-live="polite">
            {picked ? (
              <div className={styles.answer}>
                <p className={`${styles.bubble} ${styles.mine}`}>{picked.label}</p>
                <p className={styles.bubble}>{picked.reply}</p>
                <div className={styles.answerActions}>
                  <ActionButton action={picked.action} />
                  <Button variant="glass" small label="حاجة تانية" onClick={() => setPickedId(null)} />
                </div>
              </div>
            ) : (
              <div className={styles.chips} role="group" aria-label="اختيارات سريعة">
                {topics.map((topic) => (
                  <button key={topic.id} type="button" className={styles.chip} onClick={() => setPickedId(topic.id)}>
                    {topic.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className={styles.actions}>
          <Button variant="book" label="احجز استشارة" data-book="" />
          <Button variant="glass" label="الصفحة الرئيسية" href="/" />
        </div>
      </div>
    </section>
  )
}
