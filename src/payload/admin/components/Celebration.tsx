'use client'

import { useEffect, useRef, useState } from 'react'

export type Effect = 'fireworks' | 'balloons' | 'confetti' | 'gold'

const DAILY: Effect[] = ['fireworks', 'balloons', 'confetti']
const PIECES: Record<Effect, number> = { fireworks: 5, balloons: 14, confetti: 60, gold: 46 }
const LENGTH_MS = 4200
const SEEN_DAY = 'gz-cheered-day'
const SEEN_ACHIEVEMENT = 'gz-cheered-month'

const random = (min: number, max: number) => min + Math.random() * (max - min)

function prefersCalm(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function remembered(key: string, value: string): boolean {
  try {
    if (window.localStorage.getItem(key) === value) return true
    window.localStorage.setItem(key, value)
  } catch {
    return false
  }
  return false
}

export function Burst({ effect, onDone }: { effect: Effect; onDone?: () => void }) {
  const [pieces] = useState(() =>
    Array.from({ length: PIECES[effect] }, (_, index) => ({
      key: index,
      style: {
        insetInlineStart: `${random(4, 96)}%`,
        insetBlockStart: effect === 'fireworks' ? `${random(12, 55)}%` : undefined,
        animationDelay: `${random(0, effect === 'fireworks' ? 1.6 : 1.2).toFixed(2)}s`,
        animationDuration: `${random(2.4, 3.6).toFixed(2)}s`,
        rotate: effect === 'confetti' ? `${Math.round(random(0, 360))}deg` : undefined,
      },
    })),
  )

  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  useEffect(() => {
    const timer = window.setTimeout(() => done.current?.(), LENGTH_MS + 1200)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="gz-party" data-effect={effect} aria-hidden="true">
      {pieces.map((piece) => (
        <span key={piece.key} style={piece.style}>
          {effect === 'fireworks' && Array.from({ length: 12 }, (_, ray) => <i key={ray} style={{ rotate: `${ray * 30}deg` }} />)}
        </span>
      ))}
    </div>
  )
}

type Props = { day: string; words: string; achievement: { month: string; title: string; lines: string[] } | null }

// Once a day on first open, and once more the first time a member sees their announced month.
export function Celebration({ day, words, achievement }: Props) {
  const [effect, setEffect] = useState<Effect | null>(null)
  const [card, setCard] = useState<'morning' | 'achievement' | null>(null)
  const decided = useRef(false)

  useEffect(() => {
    if (decided.current) return
    decided.current = true
    const calm = prefersCalm()
    if (achievement && !remembered(SEEN_ACHIEVEMENT, achievement.month)) {
      setCard('achievement')
      if (!calm) setEffect('gold')
      return
    }
    if (remembered(SEEN_DAY, day)) return
    setCard('morning')
    if (!calm) setEffect(DAILY[Math.floor(Math.random() * DAILY.length)] ?? 'confetti')
  }, [day, achievement])

  return (
    <>
      {effect && <Burst effect={effect} onDone={() => setEffect(null)} />}
      {card && (
        <div className="gz-cheer-card" data-kind={card} role="status">
          {card === 'achievement' && achievement ? (
            <>
              <b>{achievement.title}</b>
              <ul>
                {achievement.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <small>كلمتين الصبح</small>
              <b>{words}</b>
            </>
          )}
          <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={() => setCard(null)}>
            {card === 'achievement' ? 'تسلم إيدي' : 'يلا بينا'}
          </button>
        </div>
      )}
    </>
  )
}

export function ClapButton({ name }: { name: string }) {
  const [effect, setEffect] = useState<Effect | null>(null)
  return (
    <>
      <button
        type="button"
        className="gz-btn gz-btn--ghost gz-btn--sm"
        onClick={() => setEffect(prefersCalm() ? null : 'confetti')}
        aria-label={`صقّف لـ ${name}`}
      >
        صقّف لها
      </button>
      {effect && <Burst effect={effect} onDone={() => setEffect(null)} />}
    </>
  )
}
