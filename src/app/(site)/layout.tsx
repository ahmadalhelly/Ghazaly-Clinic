import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import '@/styles/tokens.css'

export const metadata: Metadata = {
  title: { default: 'مركز د. محمد الغزالي', template: '%s · مركز د. محمد الغزالي' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F4F1EC' },
    { media: '(prefers-color-scheme: dark)', color: '#0B0B0C' },
  ],
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  )
}
