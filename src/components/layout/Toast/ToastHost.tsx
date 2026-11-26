'use client'

import { useEffect, useRef, useState } from 'react'

import styles from './Toast.module.css'

const MESSAGES: Record<string, string> = {
  soon: 'الصفحة دي جاية قريب.',
  en: 'النسخة الإنجليزية جاية في المرحلة التانية.',
}

const VISIBLE_MS = 2600

// Any element with data-toast="key" shows a short note instead of following its link.
export function ToastHost() {
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef(0)

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const trigger = (event.target as Element | null)?.closest<HTMLElement>('[data-toast]')
      if (!trigger) return
      event.preventDefault()
      setMessage(MESSAGES[trigger.dataset.toast ?? ''] ?? MESSAGES.soon ?? null)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setMessage(null), VISIBLE_MS)
    }
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('click', onClick)
      window.clearTimeout(timer.current)
    }
  }, [])

  return (
    <div className={`glass-strong ${styles.toast}`} role="status" data-on={message ? '' : undefined}>
      {message}
    </div>
  )
}
