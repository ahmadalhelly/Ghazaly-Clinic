import type { PayloadRequest, SanitizedPermissions } from 'payload'

import { can, canAny, isOwnerUser, isReportsOnly } from '../../access/permissions'
import type { IconName } from './Icon'
import { HUBS, pathOf, type Target } from './nav-entries'

export type NavTab = { href: string; label: string; icon: IconName; also: string[]; count?: number; keywords: string[] }
export type NavLink = { href: string; label: string; short: string; icon: IconName; exact: boolean; also: string[]; count?: number; tabs: NavTab[] }

export type Access = { adminRoute: string; permissions: SanitizedPermissions; user: PayloadRequest['user'] }

export function canOpen(target: Target, { permissions, user }: Access): boolean {
  if ('view' in target) {
    if (target.ownerOnly) return isOwnerUser(user)
    if (target.view === '') return !isReportsOnly(user)
    if (!target.permission) return true
    return typeof target.permission === 'string' ? can(user, target.permission) : canAny(user, target.permission)
  }
  if ('collection' in target) return Boolean(permissions.collections?.[target.collection]?.read)
  return Boolean(permissions.globals?.[target.global]?.read)
}

export function buildNav(access: Access, counts: Partial<Record<string, number>> = {}): NavLink[] {
  return HUBS.flatMap((hub): NavLink[] => {
    const tabs = hub.entries.flatMap((entry): NavTab[] =>
      canOpen(entry, access)
        ? [
            {
              href: pathOf(entry, access.adminRoute),
              label: entry.label,
              icon: entry.icon,
              also: (entry.related ?? []).map((screen) => pathOf(screen, access.adminRoute)),
              count: counts[pathOf(entry, '')],
              keywords: entry.keywords ?? [],
            },
          ]
        : [],
    )
    const first = tabs[0]
    if (!first) return []
    const total = tabs.reduce((sum, tab) => sum + (tab.count ?? 0), 0)
    return [
      {
        href: first.href,
        label: hub.label,
        short: hub.short,
        icon: hub.icon,
        exact: first.href === access.adminRoute,
        also: tabs.flatMap((tab) => [tab.href, ...tab.also]),
        count: total || undefined,
        tabs,
      },
    ]
  })
}

const within = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`)

export function isCurrent(link: NavLink, pathname: string): boolean {
  if (link.exact) return pathname === link.href
  return link.also.some((href) => within(pathname, href))
}

export function isCurrentTab(tab: NavTab, pathname: string): boolean {
  return within(pathname, tab.href) || tab.also.some((href) => within(pathname, href))
}
