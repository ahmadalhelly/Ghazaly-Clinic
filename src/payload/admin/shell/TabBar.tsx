'use client'

import { useNav } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'

import { Icon, type IconName } from './Icon'
import { isCurrent, type NavLink } from './nav-model'

const PINNED = ['الرئيسية', 'الحجوزات والعملاء', 'الريلز'] as const

function Tab({ link, current }: { link: NavLink; current: boolean }) {
  return (
    <a href={link.href} aria-current={current ? 'page' : undefined}>
      <Icon name={link.icon} />
      {link.short}
    </a>
  )
}

export function TabBar({ links }: { links: NavLink[] }) {
  const { setNavOpen } = useNav()
  const pathname = usePathname()
  const [home, bookings, reels] = PINNED.map((label) => links.find((link) => link.label === label))
  const bookingsTab = bookings?.tabs.find((tab) => tab.href.endsWith('/bookings'))
  const fab: { href: string; icon: IconName; label: string } | null = bookingsTab
    ? { href: `${bookingsTab.href}?new=1`, icon: 'plus', label: 'حجز يدوي' }
    : reels
      ? { href: `${reels.href}?tab=reels&pull=1`, icon: 'plus', label: 'ريل جديد' }
      : null

  return (
    <nav className="gz-tabbar gz-glass" aria-label="تنقل سريع">
      {home && <Tab link={home} current={isCurrent(home, pathname)} />}
      {bookings && <Tab link={bookings} current={isCurrent(bookings, pathname)} />}
      {fab && (
        <a className="gz-tabbar__fab" href={fab.href} aria-label={fab.label}>
          <Icon name={fab.icon} />
        </a>
      )}
      {reels && <Tab link={reels} current={isCurrent(reels, pathname)} />}
      <button type="button" onClick={() => setNavOpen(true)}>
        <Icon name="grid" />
        المزيد
      </button>
    </nav>
  )
}
