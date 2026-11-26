'use client'

import { useConfig, useLocale, useTheme } from '@payloadcms/ui'
import { usePathname, useSearchParams } from 'next/navigation'

import { Logo } from './Brand'
import { Icon } from './Icon'
import { locate } from './nav-entries'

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
  const { config } = useConfig()
  const pathname = usePathname()
  const params = useSearchParams()
  const admin = config.routes.admin
  const place = locate(pathname, admin)
  const editing = pathname.includes('/collections/') || pathname.includes('/globals/')
  const next = theme === 'dark' ? 'light' : 'dark'
  const themeLabel = next === 'dark' ? 'الوضع الداكن' : 'الوضع الفاتح'

  return (
    <div className="gz-topbar">
      <div className="gz-crumb">
        <Logo className="gz-logo--sm gz-crumb__logo" />
        <span className="gz-crumb__text">
          <small>{place?.group ?? ''}</small>
          <b>{place?.title ?? ''}</b>
        </span>
      </div>
      <form className="gz-search" action={`${admin}/search`} role="search">
        <Icon name="search" />
        <input name="q" defaultValue={params.get('q') ?? ''} placeholder="دوّر على عميل، حجز، عملية…" aria-label="بحث" minLength={2} maxLength={80} />
      </form>
      {editing && <ContentLocale />}
      <a className="gz-icon-btn" href={`${admin}#alerts`} aria-label="التنبيهات" title="التنبيهات">
        <Icon name="bell" />
      </a>
      <button type="button" className="gz-icon-btn" onClick={() => setTheme(next)} aria-label={themeLabel} title={themeLabel}>
        <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
      <a className="gz-btn gz-btn--ghost gz-topbar__site" href="/" target="_blank" rel="noopener">
        <Icon name="eye" />
        <span>الموقع</span>
      </a>
    </div>
  )
}
