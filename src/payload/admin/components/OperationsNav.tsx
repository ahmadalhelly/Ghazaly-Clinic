import type { ServerProps } from 'payload'

import type { Permission } from '@/domain/permission'

import { can } from '../../access/permissions'

const LINKS: { href: string; label: string; permission: Permission }[] = [
  { href: '/admin/bookings', label: 'الحجوزات', permission: 'bookings' },
  { href: '/admin/schedule', label: 'المواعيد والإجازات', permission: 'schedule' },
  { href: '/admin/backups', label: 'النسخ الاحتياطي', permission: 'backups' },
]

export function OperationsNav({ payload, user }: ServerProps) {
  const visible = LINKS.filter((link) => can(user ?? null, link.permission))
  if (!visible.length) return null
  const base = payload.config.routes.admin
  return (
    <nav className="gz-nav" aria-label="التشغيل">
      {visible.map((link) => (
        <a key={link.href} className="nav__link" href={link.href.replace('/admin', base)}>
          {link.label}
        </a>
      ))}
    </nav>
  )
}
