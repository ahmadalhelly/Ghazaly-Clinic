import config from '@payload-config'
import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'

import type { Channel, Device, VisitKind } from '@/domain/visit'
import { logger } from '@/lib/logger'

export type Visit = {
  kind: VisitKind
  path: string
  specialty: number | null
  visitor: string
  channel: Channel | null
  source: string | null
  campaign: string | null
  device: Device
}

const FLUSH_AFTER_MS = 5_000
const FLUSH_AT = 200
const QUEUE_LIMIT = 5_000

const queue: Visit[] = []
let timer: ReturnType<typeof setTimeout> | null = null

async function database() {
  const payload = await getPayload({ config })
  return (payload.db as unknown as PostgresAdapter).drizzle
}

async function insert(rows: Visit[]): Promise<void> {
  const drizzle = await database()
  const values = rows.map(
    (row) => sql`(${row.kind}, ${row.path}, ${row.specialty}, ${row.visitor}, ${row.channel}, ${row.source}, ${row.campaign}, ${row.device})`,
  )
  await drizzle.execute(
    sql`insert into visits (kind, path, specialty_id, visitor, channel, source, campaign, device) values ${sql.join(values, sql`, `)}`,
  )
}

export async function flushVisits(): Promise<void> {
  if (timer) clearTimeout(timer)
  timer = null
  const rows = queue.splice(0)
  if (rows.length === 0) return
  try {
    await insert(rows)
  } catch (error) {
    logger.warn('visits not saved', { count: rows.length, error: String(error) })
  }
}

// Page views are written in small batches so a busy page doesn't cost one database round trip per view.
export function queueVisit(visit: Visit): void {
  if (queue.length >= QUEUE_LIMIT) return
  queue.push(visit)
  if (queue.length >= FLUSH_AT) void flushVisits()
  else timer ??= setTimeout(() => void flushVisits(), FLUSH_AFTER_MS)
}

export type Attribution = { channel: Channel; source: string | null; campaign: string | null; landing: string }

// The last entry today that wasn't direct gets the credit, the way ad platforms count it; otherwise the latest direct one.
export async function attributionOf(visitor: string): Promise<Attribution | null> {
  await flushVisits()
  const drizzle = await database()
  const { rows } = await drizzle.execute(sql`
    select channel, source, campaign, path from visits
    where visitor = ${visitor} and channel is not null and created_at > now() - interval '1 day'
    order by (channel = 'direct'), created_at desc
    limit 1
  `)
  const row = rows[0] as { channel: Channel; source: string | null; campaign: string | null; path: string } | undefined
  return row ? { channel: row.channel, source: row.source, campaign: row.campaign, landing: row.path } : null
}

export async function saveVisitNow(visit: Visit): Promise<void> {
  try {
    await insert([visit])
  } catch (error) {
    logger.warn('visit not saved', { kind: visit.kind, error: String(error) })
  }
}
