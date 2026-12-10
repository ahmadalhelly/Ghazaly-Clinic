import type { Permission } from '@/domain/permission'

import type { IconName } from './Icon'

export type Target = { view: string; permission?: Permission | readonly Permission[]; ownerOnly?: boolean } | { collection: string } | { global: string }

export type Entry = Target & { label: string; related?: Target[] }

// Each hub is one rail button; its screens show as tabs at the top of the page, and the first one the user may open is its landing page.
export type Hub = { label: string; short: string; hint: string; icon: IconName; entries: Entry[] }

// Stock Payload screens that belong to a custom page, so the rail keeps that page highlighted.
const CONTENT_SCREENS: Target[] = [
  { global: 'home' },
  { collection: 'procedures' },
  { collection: 'procedure-categories' },
  { collection: 'case-studies' },
  { collection: 'site-sections' },
  { collection: 'pages' },
  { collection: 'articles' },
  { collection: 'faqs' },
  { collection: 'media' },
]

export const HUBS: Hub[] = [
  { label: 'الرئيسية', short: 'الرئيسية', hint: 'ملخص اليوم وإجراءات سريعة', icon: 'home', entries: [{ view: '', label: 'الرئيسية' }] },
  {
    label: 'الحجوزات والعملاء',
    short: 'الحجوزات',
    hint: 'الحجوزات · العملاء',
    icon: 'calendar',
    entries: [
      { view: '/bookings', permission: 'bookings', label: 'الحجوزات' },
      { view: '/leads', permission: 'patientData', label: 'العملاء', related: [{ collection: 'booking-drafts' }] },
    ],
  },
  {
    label: 'الموقع',
    short: 'الموقع',
    hint: 'المحتوى · المواعيد · المظهر · السيو · الكتابة',
    icon: 'layers',
    entries: [
      { view: '/content', permission: 'content', label: 'المحتوى', related: CONTENT_SCREENS },
      { view: '/schedule', permission: 'schedule', label: 'الفروع والمواعيد', related: [{ global: 'booking-settings' }] },
      { view: '/appearance', permission: 'appearance', label: 'المظهر', related: [{ global: 'appearance' }] },
      { view: '/watermark', permission: 'appearance', label: 'العلامة المائية', related: [{ global: 'watermark' }] },
      { view: '/seo', permission: 'content', label: 'السيو واللغات' },
      { view: '/writing', permission: 'content', label: 'مساعد الكتابة' },
    ],
  },
  {
    label: 'الريلز',
    short: 'الريلز',
    hint: 'فيسبوك وإنستجرام والموقع',
    icon: 'play',
    entries: [{ view: '/reels', permission: 'content', label: 'الريلز', related: [{ collection: 'reels' }] }],
  },
  {
    label: 'النمو',
    short: 'النمو',
    hint: 'الزيارات · التسويق · التقارير · الميزانية · نور',
    icon: 'chart',
    entries: [
      { view: '/stats', permission: 'marketing', label: 'زيارات الموقع' },
      { view: '/marketing', permission: 'marketing', label: 'التسويق والحملات', related: [{ global: 'marketing' }] },
      { view: '/reports', permission: ['bookings', 'finance'], label: 'التقارير' },
      { view: '/budget', permission: 'finance', label: 'الميزانية' },
      { view: '/noor', permission: 'noor', label: 'نور', related: [{ global: 'noor' }] },
    ],
  },
  {
    label: 'النظام',
    short: 'النظام',
    hint: 'التكاملات · الإشعارات · الفريق · الإعدادات · التحديث',
    icon: 'gear',
    entries: [
      { view: '/integrations', permission: 'integrations', label: 'التكاملات', related: [{ global: 'integrations' }] },
      { view: '/notifications', permission: 'notifications', label: 'الإشعارات والرسائل', related: [{ global: 'notifications' }] },
      { view: '/team', permission: 'team', label: 'الفريق والصلاحيات', related: [{ collection: 'users' }, { collection: 'roles' }] },
      { view: '/activity', permission: 'team', label: 'سجل النشاط' },
      { view: '/settings', permission: 'settings', label: 'الإعدادات العامة', related: [{ global: 'site-settings' }] },
      { view: '/backups', permission: 'backups', label: 'النسخ الاحتياطي' },
      { view: '/updates', ownerOnly: true, label: 'تحديث الموقع' },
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
  for (const hub of HUBS) {
    for (const entry of hub.entries) {
      const href = pathOf(entry, adminRoute)
      consider(hub.label, entry.label, href, 'view' in entry && entry.view === '')
      for (const screen of entry.related ?? []) consider(hub.label, entry.label, pathOf(screen, adminRoute), false)
    }
  }
  if (pathname === `${adminRoute}/search`) return { group: 'الرئيسية', title: 'البحث' }
  if (pathname === `${adminRoute}/account`) return { group: 'حسابك', title: 'بياناتك' }
  return best
}
