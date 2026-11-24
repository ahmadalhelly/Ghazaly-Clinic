'use client'

import { useEffect } from 'react'

// Signed-out screens get a trimmed client config without the theme setting, so Payload leaves them light.
export function SystemTheme() {
  useEffect(() => {
    if (document.cookie.split('; ').some((row) => row.startsWith('payload-theme='))) return
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => document.documentElement.setAttribute('data-theme', query.matches ? 'dark' : 'light')
    apply()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [])
  return null
}
