import type { Permission } from './permission'

export const ALERT_EVENTS = [
  'bookingRequested',
  'inviteJoined',
  'backupSucceeded',
  'backupFailed',
  'maintenanceChanged',
  'siteUpdated',
  'updateReady',
  'accountLocked',
  'credentialsChanged',
  'caseReview',
  'financeMismatch',
] as const

export type AlertEvent = (typeof ALERT_EVENTS)[number]

// Sent to one member about their own account, so roles cannot opt out of them.
export const PERSONAL_ALERT_EVENTS = ['permissionsGranted', 'monthAchievement'] as const

export type PersonalAlertEvent = (typeof PERSONAL_ALERT_EVENTS)[number]

export const PERSONAL_ALERT_LABELS: Record<PersonalAlertEvent, string> = {
  permissionsGranted: 'صلاحية جديدة',
  monthAchievement: 'إنجاز الشهر',
}

export const ALERT_EVENT_LABELS: Record<AlertEvent, string> = {
  bookingRequested: 'حجز جديد من الموقع',
  inviteJoined: 'حساب جديد من رابط دعوة',
  backupSucceeded: 'نسخة احتياطية نجحت',
  backupFailed: 'نسخة احتياطية فشلت',
  maintenanceChanged: 'تغيير وضع الصيانة',
  siteUpdated: 'تحديث الموقع خلص',
  updateReady: 'نسخة جديدة جاهزة للتحديث',
  accountLocked: 'حساب اتقفل من محاولات غلط',
  credentialsChanged: 'تغيير إيميل أو كلمة سر',
  caseReview: 'حالة متكررة محتاجة مراجعة',
  financeMismatch: 'فرق بين ميتا ونوشن في المصروفات',
}

// Nobody is told about a part of the dashboard they can't open. `owner` events go to owners only.
export const ALERT_EVENT_ACCESS: Record<AlertEvent, Permission | 'owner'> = {
  bookingRequested: 'bookings',
  inviteJoined: 'team',
  backupSucceeded: 'backups',
  backupFailed: 'backups',
  maintenanceChanged: 'settings',
  siteUpdated: 'owner',
  updateReady: 'owner',
  accountLocked: 'owner',
  credentialsChanged: 'owner',
  caseReview: 'bookings',
  financeMismatch: 'financeEdit',
}
