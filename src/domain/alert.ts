import type { Permission } from './permission'

export const ALERT_EVENTS = ['bookingRequested', 'inviteJoined', 'backupSucceeded', 'backupFailed', 'maintenanceChanged', 'siteUpdated'] as const

export type AlertEvent = (typeof ALERT_EVENTS)[number]

export const ALERT_EVENT_LABELS: Record<AlertEvent, string> = {
  bookingRequested: 'حجز جديد من الموقع',
  inviteJoined: 'حساب جديد من رابط دعوة',
  backupSucceeded: 'نسخة احتياطية نجحت',
  backupFailed: 'نسخة احتياطية فشلت',
  maintenanceChanged: 'تغيير وضع الصيانة',
  siteUpdated: 'تحديث الموقع خلص',
}

// Nobody is told about a part of the dashboard they can't open. `owner` events go to owners only.
export const ALERT_EVENT_ACCESS: Record<AlertEvent, Permission | 'owner'> = {
  bookingRequested: 'bookings',
  inviteJoined: 'team',
  backupSucceeded: 'backups',
  backupFailed: 'backups',
  maintenanceChanged: 'settings',
  siteUpdated: 'owner',
}
