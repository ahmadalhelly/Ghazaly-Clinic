import { collectPaginatedAPI } from '@notionhq/client'

import type { BookingMonth } from '@/domain/booking'
import { getEnv } from '@/lib/env'

import { dataSourceOf, notion, queryAll } from './client'
import { monthKeyOf } from './mappers'

const MONTHS_KEY = Symbol.for('ghazaly.notion.bookingMonths')
const SHEETS_KEY = Symbol.for('ghazaly.notion.monthSheets')
const MONTHS_TTL_MS = 5 * 60_000

type MonthsCache = { at: number; months: BookingMonth[] }
type Scope = typeof globalThis & { [MONTHS_KEY]?: MonthsCache; [SHEETS_KEY]?: Map<string, string> }

const scope = globalThis as Scope

function sheetCache(): Map<string, string> {
  scope[SHEETS_KEY] ??= new Map()
  return scope[SHEETS_KEY]
}

// Each month row in "Monthly Booking List" holds its bookings in an inline "Month’s List" database.
async function sheetOf(monthPageId: string): Promise<string | null> {
  const cache = sheetCache()
  const known = cache.get(monthPageId)
  if (known) return known
  const client = await notion()
  const blocks = await collectPaginatedAPI(client.blocks.children.list, { block_id: monthPageId })
  const database = blocks.find((block) => 'type' in block && block.type === 'child_database')
  if (!database) return null
  const dataSourceId = await dataSourceOf(database.id)
  cache.set(monthPageId, dataSourceId)
  return dataSourceId
}

export async function listBookingMonths(): Promise<BookingMonth[]> {
  const cached = scope[MONTHS_KEY]
  if (cached && Date.now() - cached.at < MONTHS_TTL_MS) return cached.months

  const pages = await queryAll(getEnv().NOTION_BOOKING_MONTHS_DATA_SOURCE_ID)
  const found = await Promise.all(
    pages.map(async (page) => {
      const dataSourceId = await sheetOf(page.id)
      return dataSourceId ? { pageId: page.id, key: monthKeyOf(page), dataSourceId } : null
    }),
  )
  const months = found.flatMap((month) => month ?? []).sort((a, b) => b.key.localeCompare(a.key))
  scope[MONTHS_KEY] = { at: Date.now(), months }
  return months
}

export function forgetBookingMonths(): void {
  scope[MONTHS_KEY] = undefined
}
