import type { Permission } from '@/domain/permission'

import type { IconName } from './Icon'

export type Target = { view: string; permission?: Permission } | { collection: string } | { global: string }

export type HubChild = Target & { label: string; hint: string; icon: IconName }

export type Entry = Target & { label: string; icon: IconName; children?: HubChild[] }

export type EntryGroup = { title: string; entries: Entry[] }

export const HUBS = {
  content: [
    { global: 'home', label: 'الصفحة الرئيسية', hint: 'العناوين والأرقام وترتيب الأقسام', icon: 'home' },
    { collection: 'procedures', label: 'العمليات', hint: 'الوصف والأسعار والصور لكل عملية', icon: 'spark' },
    { collection: 'procedure-categories', label: 'التخصصات', hint: 'المجموعات اللي بتظهر في عجلة التخصصات', icon: 'grid' },
    { collection: 'case-studies', label: 'قبل وبعد', hint: 'صور النتايج وموافقات المرضى', icon: 'compare' },
    { collection: 'reels', label: 'الريلز', hint: 'الفيديوهات القصيرة وزرار الحجز تحتها', icon: 'play' },
    { collection: 'articles', label: 'المقالات', hint: 'مقالات الدكتور للسيو', icon: 'article' },
    { collection: 'faqs', label: 'الأسئلة الشائعة', hint: 'الأسئلة اللي بتظهر قبل الحجز', icon: 'question' },
    { collection: 'media', label: 'الصور والفيديو', hint: 'كل الملفات المرفوعة', icon: 'image' },
  ],
  team: [
    { collection: 'users', label: 'الفريق', hint: 'حسابات الدخول للوحة', icon: 'users' },
    { collection: 'roles', label: 'الأدوار والصلاحيات', hint: 'مين يقدر يشوف ويعدل إيه', icon: 'key' },
  ],
  settings: [
    { global: 'site-settings', label: 'بيانات العيادة والصيانة', hint: 'التليفونات والسوشيال ووضع الصيانة', icon: 'gear' },
    { global: 'booking-settings', label: 'إعدادات الحجز', hint: 'جدول الحجوزات في نوشن والموافقات', icon: 'ticket' },
    { view: '/backups', permission: 'backups', label: 'النسخ الاحتياطي', hint: 'حالة النسخة اليومية ونسخة على Drive', icon: 'cloud' },
  ],
} satisfies Record<string, HubChild[]>

export type HubName = keyof typeof HUBS

export const HUB_TITLES: Record<HubName, { title: string; lead: string }> = {
  content: { title: 'المحتوى', lead: 'كل اللي بيظهر على الموقع، وكل تعديل بيتحفظ مسودة لحد ما تنشره.' },
  team: { title: 'الفريق والصلاحيات', lead: 'مين يدخل اللوحة، وكل دور يقدر يعمل إيه.' },
  settings: { title: 'الإعدادات العامة', lead: 'بيانات العيادة والحجز والنسخ الاحتياطي.' },
}

export const NAV: EntryGroup[] = [
  {
    title: 'اليوم',
    entries: [
      { view: '', label: 'الرئيسية', icon: 'home' },
      { view: '/bookings', permission: 'bookings', label: 'الحجوزات', icon: 'calendar' },
      { collection: 'booking-drafts', label: 'العملاء', icon: 'users' },
      { global: 'noor', label: 'نور', icon: 'spark' },
    ],
  },
  {
    title: 'الموقع',
    entries: [
      { view: '/content', label: 'المحتوى', icon: 'layers', children: HUBS.content },
      { view: '/schedule', permission: 'schedule', label: 'الفروع والمواعيد', icon: 'clock' },
      { global: 'appearance', label: 'المظهر', icon: 'palette' },
      { view: '/seo', permission: 'content', label: 'السيو واللغات', icon: 'globe' },
    ],
  },
  {
    title: 'النمو',
    entries: [
      { global: 'marketing', label: 'التسويق والحملات', icon: 'megaphone' },
      { view: '/reports', permission: 'bookings', label: 'التقارير', icon: 'chart' },
    ],
  },
  {
    title: 'النظام',
    entries: [
      { global: 'integrations', label: 'التكاملات', icon: 'plug' },
      { global: 'notifications', label: 'الإشعارات والرسائل', icon: 'bell' },
      { view: '/team', label: 'الفريق والصلاحيات', icon: 'shield', children: HUBS.team },
      { view: '/settings', label: 'الإعدادات العامة', icon: 'gear', children: HUBS.settings },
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
      for (const child of entry.children ?? []) consider(entry.label, child.label, pathOf(child, adminRoute), false)
    }
  }
  if (pathname === `${adminRoute}/search`) return { group: 'اليوم', title: 'البحث' }
  if (pathname === `${adminRoute}/account`) return { group: 'حسابك', title: 'بياناتك' }
  return best
}
