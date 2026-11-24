import type { PayloadRequest, SanitizedPermissions } from 'payload'

import type { Permission } from '@/domain/permission'

import { can } from '../../access/permissions'
import type { IconName } from './Icon'

type Target = { view: string; permission?: Permission } | { collection: string } | { global: string }

type Entry = Target & { label: string; icon: IconName }

const GROUPS: { title: string; entries: Entry[] }[] = [
  {
    title: 'اليوم',
    entries: [
      { view: '', label: 'الرئيسية', icon: 'home' },
      {
        view: '/bookings',
        permission: 'bookings',
        label: 'الحجوزات',
        icon: 'calendar',
      },
      {
        view: '/schedule',
        permission: 'schedule',
        label: 'المواعيد والإجازات',
        icon: 'clock',
      },
      { collection: 'booking-drafts', label: 'حجوزات ماكملتش', icon: 'users' },
    ],
  },
  {
    title: 'الموقع',
    entries: [
      { global: 'home', label: 'الصفحة الرئيسية', icon: 'layers' },
      { collection: 'procedures', label: 'العمليات', icon: 'spark' },
      { collection: 'procedure-categories', label: 'التخصصات', icon: 'grid' },
      { collection: 'case-studies', label: 'قبل وبعد', icon: 'compare' },
      { collection: 'reels', label: 'الريلز', icon: 'play' },
      { collection: 'articles', label: 'المقالات', icon: 'article' },
      { collection: 'faqs', label: 'الأسئلة الشائعة', icon: 'question' },
      { collection: 'media', label: 'الصور والفيديو', icon: 'image' },
    ],
  },
  {
    title: 'النمو',
    entries: [
      { global: 'marketing', label: 'التسويق والحملات', icon: 'megaphone' },
      { global: 'noor', label: 'نور', icon: 'spark' },
      { global: 'notifications', label: 'الرسائل والإشعارات', icon: 'bell' },
    ],
  },
  {
    title: 'النظام',
    entries: [
      { global: 'site-settings', label: 'الإعدادات العامة', icon: 'gear' },
      { global: 'appearance', label: 'المظهر والهوية', icon: 'palette' },
      { global: 'booking-settings', label: 'إعدادات الحجز', icon: 'ticket' },
      { global: 'integrations', label: 'التكاملات', icon: 'plug' },
      { collection: 'users', label: 'الفريق', icon: 'users' },
      { collection: 'roles', label: 'الأدوار والصلاحيات', icon: 'key' },
      {
        view: '/backups',
        permission: 'backups',
        label: 'النسخ الاحتياطي',
        icon: 'cloud',
      },
    ],
  },
]

export type NavLink = {
  href: string
  label: string
  icon: IconName
  exact: boolean
  count?: number
}
export type NavGroup = { title: string; links: NavLink[] }

type Context = {
  adminRoute: string
  permissions: SanitizedPermissions
  user: PayloadRequest['user']
  counts?: Partial<Record<string, number>>
}

function resolve(entry: Entry, { adminRoute, permissions, user }: Context): string | null {
  if ('view' in entry) {
    if (entry.permission && !can(user, entry.permission)) return null
    return `${adminRoute}${entry.view}`
  }
  if ('collection' in entry) {
    return permissions.collections?.[entry.collection]?.read ? `${adminRoute}/collections/${entry.collection}` : null
  }
  return permissions.globals?.[entry.global]?.read ? `${adminRoute}/globals/${entry.global}` : null
}

export function buildNav(context: Context): NavGroup[] {
  return GROUPS.map(({ title, entries }) => ({
    title,
    links: entries.flatMap((entry) => {
      const href = resolve(entry, context)
      if (!href) return []
      const key = 'collection' in entry ? entry.collection : undefined
      const count = key ? context.counts?.[key] : undefined
      return [
        {
          href,
          label: entry.label,
          icon: entry.icon,
          exact: 'view' in entry && entry.view === '',
          count,
        },
      ]
    }),
  })).filter((group) => group.links.length > 0)
}
