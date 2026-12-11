export const PERMISSIONS = [
  'bookings',
  'patientData',
  'content',
  'publish',
  'schedule',
  'appearance',
  'noor',
  'marketing',
  'notifications',
  'integrations',
  'team',
  'settings',
  'backups',
  'finance',
] as const

export type Permission = (typeof PERMISSIONS)[number]

export const PERMISSION_LABELS: Record<Permission, string> = {
  bookings: 'الحجوزات والعملاء',
  patientData: 'أرقام تليفونات المرضى وتصديرها',
  content: 'تعديل المحتوى (مسودات)',
  publish: 'نشر المحتوى',
  schedule: 'الفروع والمواعيد والإجازات',
  appearance: 'المظهر والهوية',
  noor: 'إعدادات نور',
  marketing: 'التسويق والحملات',
  notifications: 'قوالب الرسائل والإشعارات',
  integrations: 'التكاملات والمفاتيح',
  team: 'إضافة حسابات الفريق',
  settings: 'الإعدادات العامة',
  backups: 'النسخ الاحتياطي على Drive',
  finance: 'الميزانية وتقارير الإعلانات (عرض فقط)',
}
