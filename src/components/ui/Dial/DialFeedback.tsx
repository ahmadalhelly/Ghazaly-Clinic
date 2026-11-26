'use client'

import { useEffect, useRef } from 'react'

import { configureFeedback, unlockAudio } from './feedback'
import styles from './Dial.module.css'

type Props = { sound: boolean; haptics: boolean }

export function DialFeedback({ sound, haptics }: Props) {
  const haptic = useRef<HTMLInputElement>(null)

  useEffect(() => {
    configureFeedback({ sound, haptics }, haptic.current)
    const events = ['pointerdown', 'touchstart', 'keydown'] as const
    events.forEach((type) => document.addEventListener(type, unlockAudio, { passive: true }))
    return () => events.forEach((type) => document.removeEventListener(type, unlockAudio))
  }, [sound, haptics])

  return (
    <label className={styles.haptic} aria-hidden="true">
      {/* `switch` is Safari's native toggle; React passes the unknown attribute through. */}
      <input ref={haptic} type="checkbox" tabIndex={-1} {...{ switch: '' }} />
    </label>
  )
}
