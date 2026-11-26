'use client'

import { useEffect, useState } from 'react'

import { Icon } from '@/components/ui/Icon'

import styles from './BackToTop.module.css'

export function BackToTop() {
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const update = () => setShown(window.scrollY > window.innerHeight)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

  return (
    <button
      type="button"
      className={`glass ${styles.button}`}
      data-shown={shown || undefined}
      aria-label="ارجع لأول الصفحة"
      tabIndex={shown ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' })}
    >
      <Icon name="arrowUp" size={18} stroke={1.6} />
    </button>
  )
}
