import type { Permission } from './permission'

export type RolePreset = { name: string; description: string; permissions: Permission[] }

export const ROLE_PRESETS: RolePreset[] = [
  {
    name: 'مدير',
    description: 'إدارة العمل اليومي والفريق دون التكاملات والنسخ الاحتياطي',
    permissions: [
      'bookings',
      'patientData',
      'content',
      'publish',
      'schedule',
      'appearance',
      'noor',
      'marketing',
      'notifications',
      'team',
      'settings',
      'performance',
      'finance',
      'reportsManage',
      'presence',
    ],
  },
  { name: 'استقبال', description: 'الحجوزات وبيانات المرضى والمواعيد', permissions: ['bookings', 'patientData', 'schedule'] },
  { name: 'تسويق', description: 'الحملات والزيارات والمحتوى دون أرقام المرضى', permissions: ['marketing', 'content', 'bookings'] },
  { name: 'محتوى', description: 'كتابة المحتوى ونشره والمظهر', permissions: ['content', 'publish', 'appearance'] },
  { name: 'طبيب', description: 'متابعة الحجوزات وبيانات المرضى', permissions: ['bookings', 'patientData', 'presence'] },
  { name: 'تقارير', description: 'عرض تقارير الأداء والتقارير المالية فقط', permissions: ['performance', 'finance'] },
]
