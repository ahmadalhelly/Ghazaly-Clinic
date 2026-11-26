import type { Permission } from '@/domain/permission'

import type { IconName } from './Icon'

export type Target = { view: string; permission?: Permission } | { collection: string } | { global: string }

export type Entry = Target & { label: string; icon: IconName; related?: Target[] }

export type EntryGroup = { title: string; entries: Entry[] }

// Stock Payload screens that belong to a custom page, so the rail keeps that page highlighted.
const CONTENT_SCREENS: Target[] = [
  { global: 'home' },
  { collection: 'procedures' },
  { collection: 'procedure-categories' },
  { collection: 'case-studies' },
  { collection: 'reels' },
  { collection: 'site-sections' },
  { collection: 'pages' },
  { collection: 'articles' },
  { collection: 'faqs' },
  { collection: 'media' },
]

export const NAV: EntryGroup[] = [
  {
    title: 'اليوم',
    entries: [
      { view: '', label: 'الرئيسية', icon: 'home' },
      { view: '/bookings', permission: 'bookings', label: 'الحجوزات', icon: 'calendar' },
      { view: '/leads', permission: 'patientData', label: 'العملاء', icon: 'users', related: [{ collection: 'booking-drafts' }] },
      { view: '/noor', permission: 'noor', label: 'نور', icon: 'spark', related: [{ global: 'noor' }] },
    ],
  },
  {
    title: 'الموقع',
    entries: [
      { view: '/content', permission: 'content', label: 'المحتوى', icon: 'layers', related: CONTENT_SCREENS },
      { view: '/schedule', permission: 'schedule', label: 'الفروع والمواعيد', icon: 'clock', related: [{ global: 'booking-settings' }] },
      { view: '/appearance', permission: 'appearance', label: 'المظهر', icon: 'palette', related: [{ global: 'appearance' }] },
      { view: '/seo', permission: 'content', label: 'السيو واللغات', icon: 'globe' },
    ],
  },
  {
    title: 'النمو',
    entries: [
      { view: '/marketing', permission: 'marketing', label: 'التسويق والحملات', icon: 'megaphone', related: [{ global: 'marketing' }] },
      { view: '/reports', permission: 'bookings', label: 'التقارير', icon: 'chart' },
    ],
  },
  {
    title: 'النظام',
    entries: [
      { view: '/integrations', permission: 'integrations', label: 'التكاملات', icon: 'plug', related: [{ global: 'integrations' }] },
      { view: '/notifications', permission: 'notifications', label: 'الإشعارات والرسائل', icon: 'bell', related: [{ global: 'notifications' }] },
      { view: '/team', permission: 'team', label: 'الفريق والصلاحيات', icon: 'shield', related: [{ collection: 'users' }, { collection: 'roles' }] },
      {
        view: '/settings',
        permission: 'settings',
        label: 'الإعدادات العامة',
        icon: 'gear',
        related: [{ global: 'site-settings' }, { view: '/backups', permission: 'backups' }],
      },
    ],
  },
]

export function pathOf(target: Target, adminRoute: string): string {
  if ('view' in target) return `${adminRoute}${target.view}`
  if ('collection' in target) return `${adminRoute}/collections/${target.collection}`
  return `${adminRoute}/globals/${target.global}`
}

export function locate(pathname: string, adminRoute: string): { group: string; title: string } | null {
  let best: { group: string; title: string; length: number } | null = null
  const consider = (group: string, title: string, href: string, exact: boolean) => {
    const hit = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)
    if (hit && (!best || href.length > best.length)) best = { group, title, length: href.length }
  }
  for (const group of NAV) {
    for (const entry of group.entries) {
      const href = pathOf(entry, adminRoute)
      consider(group.title, entry.label, href, 'view' in entry && entry.view === '')
      for (const screen of entry.related ?? []) consider(group.title, entry.label, pathOf(screen, adminRoute), false)
    }
  }
  if (pathname === `${adminRoute}/search`) return { group: 'اليوم', title: 'البحث' }
  if (pathname === `${adminRoute}/account`) return { group: 'حسابك', title: 'بياناتك' }
  if (pathname === `${adminRoute}/backups`) return { group: 'النظام', title: 'النسخ الاحتياطي' }
  return best
}
