import type { Permission } from '@/domain/permission'

import type { IconName } from './Icon'

export type Target = { view: string; permission?: Permission | readonly Permission[]; ownerOnly?: boolean } | { collection: string } | { global: string }

export type Entry = Target & { label: string; related?: Target[]; keywords?: string[] }

// Each hub is one rail group; its screens show under it in the rail and as tabs at the top of the page.
export type Hub = { label: string; short: string; icon: IconName; entries: Entry[] }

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
  { label: 'الرئيسية', short: 'الرئيسية', icon: 'home', entries: [{ view: '', label: 'الرئيسية', keywords: ['نظرة عامة', 'ملخص اليوم'] }] },
  {
    label: 'الحجوزات والعملاء',
    short: 'الحجوزات',
    icon: 'calendar',
    entries: [
      { view: '/bookings', permission: 'bookings', label: 'الحجوزات', keywords: ['حجز يدوي', 'المواعيد', 'الأعمدة', 'تصدير'] },
      { view: '/leads', permission: 'patientData', label: 'العملاء', keywords: ['استرجاع اللي ماكملش', 'متابعة', 'مستنيين رد'], related: [{ collection: 'booking-drafts' }] },
    ],
  },
  {
    label: 'الموقع',
    short: 'الموقع',
    icon: 'layers',
    entries: [
      { view: '/content', permission: 'content', label: 'المحتوى', keywords: ['العمليات', 'قبل وبعد', 'المقالات', 'الأسئلة الشائعة', 'أقسام وصفحات', 'الصور'], related: CONTENT_SCREENS },
      { view: '/schedule', permission: 'schedule', label: 'الفروع والمواعيد', keywords: ['الإجازات', 'سعر الكشف', 'مواعيد العمل', 'الحجز الأونلاين'], related: [{ global: 'booking-settings' }] },
      { view: '/appearance', permission: 'appearance', label: 'المظهر', keywords: ['الألوان', 'الوضع الداكن', 'اللوجو', 'الحركة'], related: [{ global: 'appearance' }] },
      { view: '/watermark', permission: 'appearance', label: 'العلامة المائية', keywords: ['لوجو على الصور'], related: [{ global: 'watermark' }] },
      { view: '/seo', permission: 'content', label: 'السيو واللغات', keywords: ['جوجل', 'عنوان الصفحة', 'الوصف', 'الإنجليزي'] },
      { view: '/writing', permission: 'content', label: 'مساعد الكتابة', keywords: ['Claude', 'كتابة بوست'] },
    ],
  },
  {
    label: 'الريلز',
    short: 'الريلز',
    icon: 'play',
    entries: [{ view: '/reels', permission: 'content', label: 'الريلز', keywords: ['فيديوهات', 'Facebook', 'Instagram'], related: [{ collection: 'reels' }] }],
  },
  {
    label: 'النمو',
    short: 'النمو',
    icon: 'chart',
    entries: [
      { view: '/stats', permission: 'marketing', label: 'زيارات الموقع', keywords: ['الزوار', 'مصادر الزيارات'] },
      { view: '/marketing', permission: 'marketing', label: 'التسويق والحملات', keywords: ['أكواد التتبع', 'Pixel', 'TikTok', 'Google Analytics', 'العروض', 'روابط الحملات', 'UTM'], related: [{ global: 'marketing' }] },
      { view: '/noor', permission: 'noor', label: 'نور', keywords: ['المساعد', 'الشات', 'الأسئلة المقترحة'], related: [{ global: 'noor' }] },
    ],
  },
  {
    label: 'التقارير',
    short: 'التقارير',
    icon: 'report',
    entries: [
      { view: '/reports', permission: 'performance', label: 'تقارير الأداء', keywords: ['المودريشن', 'الحجوزات', 'العمليات', 'التحويل', 'الأهداف'] },
      { view: '/budget', permission: 'finance', label: 'التقارير المالية', keywords: ['الميزانية', 'المصاريف', 'الإعلانات', 'تكلفة الحجز'] },
      { view: '/payroll', permission: 'payroll', label: 'المرتبات والكوميشن', keywords: ['المرتب', 'الكوميشن', 'العمولة', 'الشرايح', 'المكافآت', 'العيدية', 'الكول سنتر', 'الشير', 'الريفيرال'] },
    ],
  },
  {
    label: 'النظام',
    short: 'النظام',
    icon: 'gear',
    entries: [
      { view: '/integrations', permission: 'integrations', label: 'التكاملات', keywords: ['Notion', 'نوشن', 'n8n', 'Meta', 'ميتا', 'Paymob', 'Cloudflare', 'Claude', 'Google', 'جوجل', 'مفتاح', 'توكن', 'API', 'ربط'], related: [{ global: 'integrations' }] },
      { view: '/notifications', permission: 'notifications', label: 'الإشعارات والرسائل', keywords: ['واتساب', 'تليجرام', 'قوالب الرسائل', 'التنبيهات'], related: [{ global: 'notifications' }] },
      { view: '/team', permission: 'team', label: 'الفريق والصلاحيات', keywords: ['الأعضاء', 'الأدوار', 'دعوة', 'التحقق بخطوتين', '2FA', 'الأمان'], related: [{ collection: 'users' }, { collection: 'roles' }] },
      { view: '/activity', permission: 'team', label: 'سجل النشاط', keywords: ['سجل الدخول', 'التعديلات'] },
      { view: '/settings', permission: 'settings', label: 'الإعدادات العامة', keywords: ['بيانات العيادة', 'الصيانة', 'رقم التليفون', 'واتساب', 'العنوان', 'الصفحات القانونية', 'السوشيال'], related: [{ global: 'site-settings' }] },
      { view: '/backups', permission: 'backups', label: 'النسخ الاحتياطي', keywords: ['نسخة احتياطية', 'Drive', 'R2'] },
      { view: '/updates', ownerOnly: true, label: 'تحديث الموقع', keywords: ['نسخة جديدة', 'GitHub'] },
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
  if (pathname === `${adminRoute}/account`) return { group: 'حسابك', title: 'بياناتك' }
  return best
}
