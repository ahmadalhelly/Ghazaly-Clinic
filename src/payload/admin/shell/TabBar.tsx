'use client'

import { useNav } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'

import { Icon, type IconName } from './Icon'
import type { NavGroup, NavLink } from './nav-model'

const PINNED: { match: string; short: string }[] = [
  { match: 'الرئيسية', short: 'الرئيسية' },
  { match: 'العمليات', short: 'المحتوى' },
  { match: 'الحجوزات', short: 'الحجوزات' },
  { match: 'حجوزات ماكملتش', short: 'ماكملش' },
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
  const [home, content, bookings, drafts] = pick(groups)
  const fab: { href: string; icon: IconName } | null = bookings ? { href: bookings.href, icon: 'calendar' } : null

  return (
    <nav className="gz-tabbar gz-glass" aria-label="تنقل سريع">
      {home && <Tab link={home} current={isCurrent(home, pathname)} />}
      {content && <Tab link={content} current={isCurrent(content, pathname)} />}
      {fab && (
        <a className="gz-tabbar__fab" href={fab.href} aria-label="الحجوزات">
          <Icon name={fab.icon} />
        </a>
      )}
      {drafts && <Tab link={drafts} current={isCurrent(drafts, pathname)} />}
      <button type="button" onClick={() => setNavOpen(true)}>
        <Icon name="grid" />
        المزيد
      </button>
    </nav>
  )
}
