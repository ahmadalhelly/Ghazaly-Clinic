'use client'

import { usePathname } from 'next/navigation'

import { Icon } from './Icon'
import { isCurrent, isCurrentTab, type NavLink } from './nav-model'

// The screens grouped under the current rail button, as tabs above the page.
export function HubTabs({ links }: { links: NavLink[] }) {
  const pathname = usePathname()
  const hub = links.find((link) => isCurrent(link, pathname))
  if (!hub || hub.tabs.length < 2) return null
  return (
    <nav className="gz-hub-tabs" aria-label={hub.label}>
      {hub.tabs.map((tab) => (
        <a key={tab.href} href={tab.href} aria-current={isCurrentTab(tab, pathname) ? 'page' : undefined}>
          <Icon name={tab.icon} />
          {tab.label}
          {tab.count ? <span className="gz-rail__count">{tab.count}</span> : null}
        </a>
      ))}
    </nav>
  )
}
