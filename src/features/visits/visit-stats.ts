import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

import type { Channel, Device } from '@/domain/visit'

export type VisitStats = {
  visitors: number
  views: number
  bookingOpens: number
  bookings: number
  liveNow: number
  daily: { day: string; visitors: number }[]
  channels: { channel: Channel; visitors: number; bookings: number }[]
  pages: { path: string; views: number }[]
  specialties: { id: number; views: number; visitors: number }[]
  devices: { device: Device; visitors: number }[]
}

const count = (value: unknown) => Number(value ?? 0)

// A visitor key changes every day, so "visitors" over a period is the sum of each day's unique visitors.
export async function loadVisitStats(payload: Payload, days: number): Promise<VisitStats> {
  const db = (payload.db as unknown as PostgresAdapter).drizzle
  const since = sql`now() - make_interval(days => ${days})`
  const day = sql`to_char(created_at at time zone 'Africa/Cairo', 'YYYY-MM-DD')`

  const [totals, live, daily, channels, pages, specialties, devices] = await Promise.all([
    db.execute(sql`
      select
        count(*) filter (where kind = 'page') as views,
        count(distinct (${day}, visitor)) as visitors,
        count(distinct (${day}, visitor)) filter (where kind = 'bookingOpen') as booking_opens,
        count(*) filter (where kind = 'booking') as bookings
      from visits where created_at > ${since}`),
    db.execute(sql`select count(distinct visitor) as visitors from visits where created_at > now() - interval '30 minutes' and kind <> 'booking'`),
    db.execute(sql`select ${day} as day, count(distinct visitor) as visitors from visits where created_at > ${since} group by 1 order by 1`),
    db.execute(sql`
      select channel,
        count(distinct (${day}, visitor)) filter (where kind <> 'booking') as visitors,
        count(*) filter (where kind = 'booking') as bookings
      from visits where created_at > ${since} and channel is not null
      group by channel order by 2 desc`),
    db.execute(sql`select path, count(*) as views from visits where created_at > ${since} and kind = 'page' group by path order by 2 desc limit 8`),
    db.execute(sql`
      select specialty_id as id, count(*) as views, count(distinct (${day}, visitor)) as visitors
      from visits where created_at > ${since} and kind = 'specialty' and specialty_id is not null
      group by specialty_id order by 2 desc`),
    db.execute(sql`select device, count(distinct (${day}, visitor)) as visitors from visits where created_at > ${since} and kind <> 'booking' group by device order by 2 desc`),
  ])

  const total = totals.rows[0] ?? {}
  return {
    visitors: count(total.visitors),
    views: count(total.views),
    bookingOpens: count(total.booking_opens),
    bookings: count(total.bookings),
    liveNow: count(live.rows[0]?.visitors),
    daily: daily.rows.map((row) => ({ day: String(row.day), visitors: count(row.visitors) })),
    channels: channels.rows.map((row) => ({ channel: row.channel as Channel, visitors: count(row.visitors), bookings: count(row.bookings) })),
    pages: pages.rows.map((row) => ({ path: String(row.path), views: count(row.views) })),
    specialties: specialties.rows.map((row) => ({ id: count(row.id), views: count(row.views), visitors: count(row.visitors) })),
    devices: devices.rows.map((row) => ({ device: row.device as Device, visitors: count(row.visitors) })),
  }
}
