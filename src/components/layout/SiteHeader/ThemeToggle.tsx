'use client'

import { Icon } from '@/components/ui/Icon'
import { IconButton } from '@/components/ui/IconButton/IconButton'

import { setTheme } from './set-theme'

// The page flips at once; the cookie makes the server render the same theme on the next visit.
export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement
    const current = root.dataset.theme ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    const next = current === 'dark' ? 'light' : 'dark'
    root.dataset.theme = next
    void setTheme(next)
  }

  return (
    <IconButton
      icon="moon"
      label="تبديل الوضع الفاتح والداكن"
      onClick={toggle}
      glyph={
        <>
          <Icon name="moon" className="only-light" />
          <Icon name="sun" className="only-dark" />
        </>
      }
    />
  )
}
