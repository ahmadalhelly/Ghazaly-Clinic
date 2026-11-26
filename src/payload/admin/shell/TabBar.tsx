'use client'

import { useNav } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'

import { Icon, type IconName } from './Icon'
import type { NavGroup, NavLink } from './nav-model'

const PINNED: { match: string; short: string }[] = [
  { match: 'الرئيسية', short: 'الرئيسية' },
  { match: 'الحجوزات', short: 'الحجوزات' },
  { match: 'العملاء', short: 'العملاء' },
  { match: 'المحتوى', short: 'المحتوى' },
]

function pick(groups: NavGroup[]) {
  const links = groups.flatMap((group) => group.links)
  return PINNED.map(({ match, short }) => {
    const link = links.find((candidate) => candidate.label === match)
    return link ? { ...link, label: short } : null
  })
}

function Tab({ link, current }: { link: NavLink; current: boolean }) {
  return (
    <a href={link.href} aria-current={current ? 'page' : undefined}>
      <Icon name={link.icon} />
      {link.label}
    </a>
  )
}

export function TabBar({ groups, isCurrent }: { groups: NavGroup[]; isCurrent: (link: NavLink, pathname: string) => boolean }) {
  const { setNavOpen } = useNav()
  const pathname = usePathname()
  const [home, bookings, clients, content] = pick(groups)
  const fab: { href: string; icon: IconName; label: string } | null = bookings
    ? { href: `${bookings.href}?new=1`, icon: 'plus', label: 'حجز يدوي' }
    : content
      ? { href: content.href, icon: 'plus', label: 'أضف محتوى' }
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
      {clients && <Tab link={clients} current={isCurrent(clients, pathname)} />}
      <button type="button" onClick={() => setNavOpen(true)}>
        <Icon name="grid" />
        المزيد
      </button>
    </nav>
  )
}
