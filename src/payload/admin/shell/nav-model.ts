import type { PayloadRequest, SanitizedPermissions } from 'payload'

import { can } from '../../access/permissions'
import type { IconName } from './Icon'
import { NAV, pathOf, type Target } from './nav-entries'

export type NavLink = { href: string; label: string; icon: IconName; exact: boolean; also: string[]; count?: number }
export type NavGroup = { title: string; links: NavLink[] }

export type Access = { adminRoute: string; permissions: SanitizedPermissions; user: PayloadRequest['user'] }

export function canOpen(target: Target, { permissions, user }: Access): boolean {
  if ('view' in target) return !target.permission || can(user, target.permission)
  if ('collection' in target) return Boolean(permissions.collections?.[target.collection]?.read)
  return Boolean(permissions.globals?.[target.global]?.read)
}

export function buildNav(access: Access, counts: Partial<Record<string, number>> = {}): NavGroup[] {
  return NAV.map(({ title, entries }) => ({
    title,
    links: entries.flatMap((entry): NavLink[] => {
      const children = (entry.children ?? []).filter((child) => canOpen(child, access))
      if (entry.children ? children.length === 0 : !canOpen(entry, access)) return []
      return [
        {
          href: pathOf(entry, access.adminRoute),
          label: entry.label,
          icon: entry.icon,
          exact: 'view' in entry && entry.view === '',
          also: children.map((child) => pathOf(child, access.adminRoute)),
          count: 'collection' in entry ? counts[entry.collection] : undefined,
        },
      ]
    }),
  })).filter((group) => group.links.length > 0)
}
