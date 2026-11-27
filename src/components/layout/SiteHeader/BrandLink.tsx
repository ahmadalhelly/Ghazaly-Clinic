'use client'

import type { ReactNode } from 'react'

import { useLongPress } from './useLongPress'

const isInstalledApp = () => window.matchMedia('(display-mode: standalone)').matches

// Inside the installed app, holding the logo opens the staff login. In a browser tab it is a plain home link.
export function BrandLink({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const press = useLongPress(() => {
    if (isInstalledApp()) window.location.assign('/admin')
  })

  return (
    <a className={className} href="/" aria-label={label} {...press}>
      {children}
    </a>
  )
}
