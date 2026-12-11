import type { GlobalConfig } from 'payload'

import { allow, canAny } from '../access/permissions'

export const ReportTargets: GlobalConfig = {
  slug: 'report-targets',
  label: 'أهداف التقارير',
  admin: { group: 'الإعدادات', hidden: true },
  access: {
    read: ({ req }) => canAny(req.user, ['performance', 'finance', 'reportsManage']),
    update: allow('reportsManage'),
  },
  fields: [
    { name: 'monthlyBookings', label: 'الحجوزات المستهدفة شهريًا', type: 'number', min: 0, max: 100000 },
    { name: 'attendanceRate', label: 'نسبة الحضور المستهدفة (%)', type: 'number', min: 0, max: 100 },
    { name: 'monthlyOperations', label: 'العمليات المستهدفة شهريًا', type: 'number', min: 0, max: 100000 },
    { name: 'monthlyBudget', label: 'الميزانية الشهرية (ج.م)', type: 'number', min: 0, max: 100000000 },
  ],
}
