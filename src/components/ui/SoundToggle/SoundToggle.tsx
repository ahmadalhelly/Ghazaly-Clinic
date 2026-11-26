'use client'

import { useSyncExternalStore } from 'react'

import { isSoundOn, subscribeSound, toggleSound } from '../Dial/feedback'
import { Icon } from '../Icon'
import styles from './SoundToggle.module.css'

export function SoundToggle({ className }: { className?: string }) {
  const on = useSyncExternalStore(subscribeSound, isSoundOn, () => true)
  return (
    <button type="button" className={[styles.toggle, className].filter(Boolean).join(' ')} aria-pressed={on} aria-label="صوت العجلة" onClick={toggleSound}>
      <Icon name={on ? 'soundOn' : 'soundOff'} size={16} />
    </button>
  )
}
