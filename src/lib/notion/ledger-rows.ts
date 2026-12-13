import { getEnv } from '@/lib/env'
import { logger } from '@/lib/logger'

import { dataSourceOf, notion, queryAll } from './client'
import type { NotionPage } from './read-property'

// The finance sheets are laid out a month ahead with blank rows, and each month's row in «Yearly summary»
// sums the rows linked to it. A new entry fills the month's first blank row so it lands where it would by hand.

// Columns that are part of the blank layout or worked out by Notion, so they don't make a row "used".
const LAYOUT_COLUMNS = new Set(['month', 'Month'])
const COMPUTED_TYPES = new Set(['created_time', 'last_edited_time', 'created_by', 'last_edited_by', 'formula', 'rollup', 'relation', 'unique_id'])

type AnyProperty = { type: string } & Record<string, unknown>

function hasValue(property: AnyProperty): boolean {
  const value = property[property.type]
  if (value === null || value === undefined || value === false) return false
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'string') return value.trim().length > 0
  return true
}

export function isBlankLedgerRow(page: NotionPage): boolean {
  return Object.entries(page.properties).every(([name, property]) => {
    if (LAYOUT_COLUMNS.has(name) || COMPUTED_TYPES.has(property.type)) return true
    return !hasValue(property as AnyProperty)
  })
}

const compact = (id: string) => id.replace(/-/g, '').toLowerCase()

const monthOf = (page: NotionPage): string | null => {
  const property = page.properties.Month as AnyProperty | undefined
  const option = property?.type === 'select' ? (property.select as { name: string } | null) : null
  return option?.name ?? null
}

// The view's order is what the person sees; rows the view doesn't list come last, oldest first.
export function firstBlankRow(pages: NotionPage[], monthName: string, viewOrder: string[]): string | null {
  const blanks = pages.filter((page) => monthOf(page) === monthName && isBlankLedgerRow(page))
  if (blanks.length === 0) return null
  const position = new Map(viewOrder.map((id, index) => [compact(id), index]))
  const rank = (page: NotionPage) => position.get(compact(page.id)) ?? Number.MAX_SAFE_INTEGER
  const [first] = [...blanks].sort((a, b) => rank(a) - rank(b) || a.created_time.localeCompare(b.created_time) || a.id.localeCompare(b.id))
  return first?.id ?? null
}

// «Yearly summary» names months in full ("January") or short ("Aug"); the ledger uses the short name.
export function summaryRowFor(rows: NotionPage[], monthName: string, date: string | null): string | null {
  const short = monthName.slice(0, 3).toLowerCase()
  const matching = rows.filter((row) => monthOf(row)?.slice(0, 3).toLowerCase() === short)
  if (matching.length <= 1) return matching[0]?.id ?? null
  const year = date?.slice(0, 4)
  const sameYear = matching.find((row) => {
    const property = row.properties.Date as AnyProperty | undefined
    const start = property?.type === 'date' ? (property.date as { start: string } | null)?.start : undefined
    return year !== undefined && start?.startsWith(year)
  })
  return (sameYear ?? matching[0])?.id ?? null
}

async function viewOrder(dataSourceId: string): Promise<string[]> {
  const client = await notion()
  const views = await client.views.list({ data_source_id: dataSourceId, page_size: 10 })
  const view = views.results[0]
  if (!view) return []
  const query = await client.views.queries.create({ view_id: view.id, page_size: 100 })
  const ids = query.results.map((row) => row.id)
  let cursor = query.next_cursor
  while (cursor) {
    const page = await client.views.queries.results({ view_id: view.id, query_id: query.id, start_cursor: cursor, page_size: 100 })
    ids.push(...page.results.map((row) => row.id))
    cursor = page.next_cursor
  }
  await client.views.queries.delete({ view_id: view.id, query_id: query.id }).catch(() => undefined)
  return ids
}

// Without the view's order a blank row in the middle could be filled, leaving gaps above it, so a new row is added instead.
export async function blankRowFor(sheetSourceId: string, monthName: string): Promise<string | null> {
  const dataSourceId = await dataSourceOf(sheetSourceId)
  try {
    const [pages, order] = await Promise.all([
      queryAll(dataSourceId, { filter: { property: 'Month', select: { equals: monthName } } }),
      viewOrder(dataSourceId),
    ])
    if (order.length === 0) return null
    return firstBlankRow(pages, monthName, order)
  } catch (error) {
    logger.warn('ledger blank row lookup failed', { error: String(error) })
    return null
  }
}

async function relationIds(pageId: string, propertyId: string): Promise<string[]> {
  const client = await notion()
  const ids: string[] = []
  let cursor: string | null | undefined
  do {
    const response = await client.pages.properties.retrieve({ page_id: pageId, property_id: propertyId, start_cursor: cursor ?? undefined })
    if (response.object !== 'list') break
    for (const item of response.results) if (item.type === 'relation') ids.push(item.relation.id)
    cursor = response.next_cursor
  } while (cursor)
  return ids
}

// The summary's own relation to this sheet is found from its schema, so a renamed column still works.
export async function linkToMonthSummary(sheetSourceId: string, pageId: string, monthName: string, date: string | null): Promise<void> {
  try {
    const client = await notion()
    const summaryId = await dataSourceOf(getEnv().NOTION_SUMMARY_DATA_SOURCE_ID)
    const sheetId = compact(await dataSourceOf(sheetSourceId))
    const summary = await client.dataSources.retrieve({ data_source_id: summaryId })
    const relation = Object.values(summary.properties).find(
      (property) => property.type === 'relation' && compact(property.relation.data_source_id) === sheetId,
    )
    if (!relation) return
    const target = summaryRowFor(await queryAll(summaryId), monthName, date)
    if (!target) return
    const linked = await relationIds(target, relation.id)
    if (linked.some((id) => compact(id) === compact(pageId))) return
    await client.pages.update({ page_id: target, properties: { [relation.name]: { relation: [...linked, pageId].map((id) => ({ id })) } } })
  } catch (error) {
    logger.warn('ledger summary link failed', { page: pageId, error: String(error) })
  }
}
