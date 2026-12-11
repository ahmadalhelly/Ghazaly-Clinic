import type { Booking, BookingSource } from '@/domain/booking'
import { addDays } from '@/lib/dates'

export const SOURCE_GROUPS: { label: string; sources: BookingSource[] }[] = [
  { label: 'إعلانات فيسبوك وإنستجرام', sources: ['facebook', 'instagram', 'messenger'] },
  { label: 'تيك توك', sources: ['tiktok'] },
  { label: 'واتساب ونور', sources: ['whatsapp'] },
  { label: 'الموقع', sources: ['website'] },
  { label: 'الكول سنتر ومباشر', sources: ['callCenter', 'unknown'] },
]

const dayOf = (instant: string) => instant.slice(0, 10)

export function createdBetween(bookings: Booking[], from: string, to: string): Booking[] {
  return bookings.filter((booking) => dayOf(booking.createdAt) >= from && dayOf(booking.createdAt) <= to)
}

export function dailyCounts(instants: string[], today: string, days: number): number[] {
  return Array.from({ length: days }, (_, index) => {
    const day = addDays(today, index - days + 1)
    return instants.filter((instant) => dayOf(instant) === day).length
  })
}

export function weekOverWeek(instants: string[], today: string): { current: number; previous: number } {
  const days = instants.map(dayOf)
  const weekStart = addDays(today, -6)
  const previousStart = addDays(today, -13)
  return {
    current: days.filter((day) => day >= weekStart && day <= today).length,
    previous: days.filter((day) => day >= previousStart && day < weekStart).length,
  }
}

export function changeText(current: number, previous: number): { text: string; tone?: 'up' | 'down' } | undefined {
  if (previous === 0) return current ? { text: 'أول أسبوع فيه أرقام', tone: 'up' } : undefined
  const change = Math.round(((current - previous) / previous) * 100)
  if (change === 0) return { text: 'زي الأسبوع اللي فات' }
  return { text: `${change > 0 ? '+' : '−'}${Math.abs(change)}% عن الأسبوع اللي فات`, tone: change > 0 ? 'up' : 'down' }
}

export function attendanceRate(bookings: Booking[], from: string, today: string): number | null {
  const due = bookings.filter((booking) => booking.date && booking.date >= from && booking.date < today)
  const attended = due.filter((booking) => booking.attendance === 'attended').length
  const missed = due.filter((booking) => booking.attendance === 'noShow').length
  return attended + missed === 0 ? null : Math.round((attended / (attended + missed)) * 100)
}

export function sourceSharesFrom(counts: Partial<Record<BookingSource, number>>): { label: string; value: number | null }[] {
  const total = Object.values(counts).reduce((sum, count) => sum + (count ?? 0), 0)
  return SOURCE_GROUPS.map((group) => {
    const count = group.sources.reduce((sum, source) => sum + (counts[source] ?? 0), 0)
    return { label: group.label, value: total ? Math.round((count / total) * 100) : null }
  })
}

export function sourceShares(bookings: Booking[]): { label: string; value: number | null }[] {
  const counts: Partial<Record<BookingSource, number>> = {}
  for (const booking of bookings) counts[booking.source] = (counts[booking.source] ?? 0) + 1
  return sourceSharesFrom(counts)
}
