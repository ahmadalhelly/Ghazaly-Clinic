import type { Metadata, Viewport } from 'next'
import { Alexandria, Bodoni_Moda } from 'next/font/google'
import { cookies } from 'next/headers'
import type { ReactNode } from 'react'

import { isTheme, THEME_COOKIE } from '@/components/layout/SiteHeader/theme'
import { ServiceWorker } from '@/features/app-shell/ServiceWorker'
import { getAppearance } from '@/payload/content'

import '@/styles/tokens.css'
import '@/styles/globals.css'

import { themeStyle } from './theme-style'

const alexandria = Alexandria({ subsets: ['arabic', 'latin'], weight: ['200', '300', '400', '500'], variable: '--font-alexandria', display: 'swap' })
const bodoni = Bodoni_Moda({ subsets: ['latin'], weight: '400', style: 'italic', variable: '--font-bodoni', display: 'swap' })

// Every page reads the visitor's theme cookie and live clinic data, so nothing is prerendered at build time.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: { default: 'عيادات د. محمد الغزالي لجراحات التجميل', template: '%s · عيادات د. محمد الغزالي' },
  description: 'جراحات تجميل الوجه والجسم والثدي مع د. محمد الغزالي، مدرس واستشاري جراحات التجميل بكلية الطب. عيادات في طنطا والتجمع الخامس وكشف أونلاين.',
  icons: { icon: '/favicon.ico', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'الغزالي', statusBarStyle: 'black-translucent' },
}

export const viewport: Viewport = {
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F4F1EC' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0B0C' },
  ],
}

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const [appearance, jar] = await Promise.all([getAppearance(), cookies()])
  const chosen = jar.get(THEME_COOKIE)?.value
  const fallback = appearance.defaultMode === 'light' || appearance.defaultMode === 'dark' ? appearance.defaultMode : undefined
  const theme = isTheme(chosen) ? chosen : fallback
  const overrides = themeStyle(appearance)

  return (
    <html lang="ar" dir="rtl" data-theme={theme} data-motion={appearance.motion === false ? 'off' : undefined} className={`${alexandria.variable} ${bodoni.variable}`}>
      <body>
        {overrides && <style>{overrides}</style>}
        {children}
        <ServiceWorker />
      </body>
    </html>
  )
}
