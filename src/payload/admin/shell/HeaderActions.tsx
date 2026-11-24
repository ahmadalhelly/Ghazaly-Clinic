'use client'

import { useLocale, useTheme } from '@payloadcms/ui'
import { usePathname, useSearchParams } from 'next/navigation'

import { Icon } from './Icon'

const CONTENT_LOCALES = [
  { code: 'ar', label: 'عربي' },
  { code: 'en', label: 'EN' },
] as const

function ContentLocale() {
  const { code } = useLocale()
  const pathname = usePathname()
  const params = useSearchParams()

  const hrefFor = (locale: string) => {
    const next = new URLSearchParams(params.toString())
    next.set('locale', locale)
    return `${pathname}?${next.toString()}`
  }

  return (
    <div className="gz-seg" role="group" aria-label="لغة المحتوى اللي بتعدله">
      {CONTENT_LOCALES.map((locale) => (
        <a key={locale.code} href={hrefFor(locale.code)} aria-current={code === locale.code ? 'true' : undefined} lang={locale.code}>
          {locale.label}
        </a>
      ))}
    </div>
  )
}

export function HeaderActions() {
  const { theme, setTheme } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = next === 'dark' ? 'الوضع الداكن' : 'الوضع الفاتح'

  return (
    <div className="gz-actions">
      <ContentLocale />
      <button type="button" className="gz-icon-btn" onClick={() => setTheme(next)} aria-label={label} title={label}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
      <a className="gz-btn gz-btn--ghost" href="/" target="_blank" rel="noopener">
        <Icon name="eye" />
        <span>الموقع</span>
      </a>
    </div>
  )
}
