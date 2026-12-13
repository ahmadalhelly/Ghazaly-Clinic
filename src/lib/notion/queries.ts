import { unstable_cache } from 'next/cache'

import type { BranchSchedule } from '@/domain/branch'
import type { Booking, BookingChoices } from '@/domain/booking'
import type { Closure } from '@/domain/closure'
import type { ExpenseEntry, FundingEntry, LedgerChoices } from '@/domain/finance'
import type { ProcedurePrice } from '@/domain/procedure'
import { getEnv } from '@/lib/env'

import { dataSourceOf, notion, queryAll, retrievePageIn } from './client'
import {
  toBooking,
  toBookingChoices,
  toBranchSchedule,
  toClosure,
  toExpenseEntry,
  toFundingEntry,
  toLedgerChoices,
  toProcedurePrice,
} from './mappers'

export const NOTION_TAGS = {
  schedule: 'notion:schedule',
  closures: 'notion:closures',
  prices: 'notion:prices',
  bookings: 'notion:bookings',
} as const

export const getSchedules = unstable_cache(
  async (): Promise<BranchSchedule[]> => {
    const pages = await queryAll(getEnv().NOTION_SCHEDULE_DATA_SOURCE_ID)
    return pages.flatMap((page) => toBranchSchedule(page) ?? [])
  },
  ['notion-schedules'],
  { tags: [NOTION_TAGS.schedule], revalidate: 3600 },
)

export const getClosures = unstable_cache(
  async (): Promise<Closure[]> => {
    const pages = await queryAll(getEnv().NOTION_CLOSURES_DATA_SOURCE_ID, {
      sorts: [{ property: 'الفترة', direction: 'ascending' }],
    })
    return pages.flatMap((page) => toClosure(page) ?? [])
  },
  ['notion-closures'],
  { tags: [NOTION_TAGS.closures], revalidate: 3600 },
)

export const getProcedurePrices = unstable_cache(
  async (): Promise<ProcedurePrice[]> => {
    const pages = await queryAll(getEnv().NOTION_PRICES_DATA_SOURCE_ID)
    return pages.flatMap((page) => toProcedurePrice(page) ?? [])
  },
  ['notion-prices'],
  { tags: [NOTION_TAGS.prices], revalidate: 3600 },
)

// Bookings are staff data: never cached, and the data source changes every month,
// so the caller passes the id stored in the dashboard settings.
export async function getBookings(dataSourceId: string): Promise<Booking[]> {
  const pages = await queryAll(dataSourceId, { sorts: [{ property: 'تاريخ الفحص', direction: 'ascending' }] })
  return pages.map(toBooking)
}

export async function getBooking(pageId: string, dataSourceId: string): Promise<Booking | null> {
  const page = await retrievePageIn(pageId, dataSourceId)
  return page ? toBooking(page) : null
}

// The option lists come from the sheet itself, so a choice added in Notion shows in the panel right away.
export async function getBookingChoices(dataSourceId: string): Promise<BookingChoices> {
  const source = await (await notion()).dataSources.retrieve({ data_source_id: await dataSourceOf(dataSourceId) })
  return toBookingChoices(source.properties as Parameters<typeof toBookingChoices>[0])
}

// Finance rows are read fresh like bookings: they are private and edited by hand during the month.
export async function getExpenses(): Promise<ExpenseEntry[]> {
  return (await queryAll(getEnv().NOTION_EXPENSES_DATA_SOURCE_ID)).map(toExpenseEntry)
}

export async function getFunding(): Promise<FundingEntry[]> {
  return (await queryAll(getEnv().NOTION_FUNDING_DATA_SOURCE_ID)).map(toFundingEntry)
}

export async function getLedgerChoices(): Promise<LedgerChoices> {
  const client = await notion()
  const env = getEnv()
  const schemaOf = async (id: string) => (await client.dataSources.retrieve({ data_source_id: await dataSourceOf(id) })).properties
  const [expense, funding] = await Promise.all([schemaOf(env.NOTION_EXPENSES_DATA_SOURCE_ID), schemaOf(env.NOTION_FUNDING_DATA_SOURCE_ID)])
  type Schema = Parameters<typeof toLedgerChoices>[0]
  return toLedgerChoices(expense as Schema, funding as Schema)
}
