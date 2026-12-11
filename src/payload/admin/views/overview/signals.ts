import type { PayloadRequest } from 'payload'

import type { Booking } from '@/domain/booking'
import { addDays, CLINIC_TIME_ZONE } from '@/lib/dates'

import { type BackupStatus } from '../../backup-status'
import { type IntegrationStatus } from '../../data/integrations'
import { type Loaded } from '../../data/notion'
import { BRANCH_LABEL, formatDateTime } from '../../labels'

export type Alert = { tone: 'warn' | 'danger' | 'info'; title: string; body?: string; href?: string }
const hourFormatter = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: CLINIC_TIME_ZONE })
const weekdayFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', timeZone: 'UTC' })
export const middayOf = (isoDate: string) => new Date(`${isoDate}T12:00:00Z`)

export function greeting(now: Date, name: string): string {
  const part = Number(hourFormatter.format(now)) < 12 ? 'صباح الخير' : 'مساء الخير'
  return name ? `${part} يا ${name}` : part
}

export function headline(upcoming: Booking[], waiting: number): string {
  const first = upcoming[0]
  const tail = waiting ? ` و${waiting} حجوزات مستنية تأكيد` : '، وكل الحجوزات متأكدة'
  if (!first?.date) return waiting ? `عندك ${waiting} حجوزات مستنية تأكيد` : 'مفيش مواعيد جاية لحد دلوقتي'
  const sameDay = upcoming.filter((booking) => booking.date === first.date)
  const where = first.branch ? ` في ${BRANCH_LABEL[first.branch]}` : ''
  return `عندك ${sameDay.length} مواعيد ${weekdayFormatter.format(middayOf(first.date))}${where}${tail}`
}

export async function countDrafts(req: PayloadRequest, since: string): Promise<{ total: number; withBranch: number; created: string[] }> {
  const { docs } = await req.payload.find({
    collection: 'booking-drafts',
    where: { createdAt: { greater_than_equal: `${since}T00:00:00.000Z` } },
    select: { branch: true, createdAt: true },
    limit: 2000,
    depth: 0,
    pagination: false,
    req,
  })
  return { total: docs.length, withBranch: docs.filter((doc) => doc.branch).length, created: docs.map((doc) => doc.createdAt) }
}

export async function countExpiringConsents(req: PayloadRequest, today: string): Promise<number> {
  const settings = await req.payload.findGlobal({ slug: 'booking-settings', depth: 0, req })
  const { totalDocs } = await req.payload.count({
    collection: 'case-studies',
    where: {
      'consent.status': { equals: 'granted' },
      'consent.expiresAt': { less_than_equal: addDays(today, settings.consent?.warnDaysBefore ?? 14) },
    },
    req,
  })
  return totalDocs
}

export function backupAlert(status: BackupStatus, href: string): Alert | null {
  const { health, lastRun, lastFailure } = status
  if (lastRun?.status === 'failed') return { tone: 'danger', title: 'آخر نسخة احتياطية فشلت', body: lastFailure?.error ?? undefined, href }
  if (health.state === 'never') return { tone: 'warn', title: 'لسه مفيش نسخة احتياطية يومية اتسجلت', href }
  if (health.state === 'late') {
    const body = health.lastSuccessAt ? `آخر نسخة: ${formatDateTime(health.lastSuccessAt)}` : undefined
    return { tone: 'warn', title: 'فات أكتر من يوم من غير نسخة احتياطية', body, href }
  }
  return null
}

export function connectionAlerts(status: IntegrationStatus | null, notion: Loaded<Booking[]> | null, href: string): Alert[] {
  const alerts: Alert[] = []
  if (notion?.state === 'disconnected' || status?.notion === 'off') {
    alerts.push({ tone: 'danger', title: 'نوشن مش متربط', body: 'الحجوزات والمواعيد والأسعار بتيجي منه. الصق الـ Token من صفحة التكاملات.', href })
  } else if (notion?.state === 'error') {
    alerts.push({ tone: 'danger', title: 'نوشن مش بيرد دلوقتي', body: 'جرّب كمان دقيقة، ولو اتكررت اختبر الربط من التكاملات.', href })
  }
  if (status?.n8n === 'off')
    alerts.push({ tone: 'warn', title: 'n8n مش متربط', body: 'رسايل واتساب وتليجرام مش هتتبعت لحد ما تحط رابط الـ Webhook.', href })
  if (status?.meta === 'warn') {
    alerts.push({
      tone: 'danger',
      title: 'Meta Conversions API محتاج توكن',
      body: 'البكسل شغال من المتصفح بس، فجزء من الحجوزات مش بيوصل للإعلانات.',
      href,
    })
  }
  return alerts
}
