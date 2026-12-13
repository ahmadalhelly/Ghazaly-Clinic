import { revalidateTag } from 'next/cache'

import type { BranchSchedule } from '@/domain/branch'
import type { BookingFields, BookingStatus, OperationOutcome } from '@/domain/booking'
import type { Closure } from '@/domain/closure'
import type { ExpenseFields, FundingFields } from '@/domain/finance'
import { getEnv } from '@/lib/env'

import { dataSourceOf, notion, retrievePageIn } from './client'
import { blankRowFor, linkToMonthSummary } from './ledger-rows'
import {
  fromBookingFields,
  fromBookingStatus,
  fromBranchSchedule,
  fromClosure,
  fromClosureActive,
  fromExpenseFields,
  fromExpensePatch,
  fromFundingFields,
  fromOutcome,
  withRegistrar,
} from './mappers'
import { NOTION_TAGS } from './queries'

type PageProperties = Parameters<Awaited<ReturnType<typeof notion>>['pages']['update']>[0]['properties']

export class ForeignPageError extends Error {}

async function updatePageIn(dataSourceId: string, pageId: string, properties: unknown): Promise<void> {
  if (!(await retrievePageIn(pageId, dataSourceId))) throw new ForeignPageError(pageId)
  await (await notion()).pages.update({ page_id: pageId, properties: properties as PageProperties })
}

export async function updateSchedule(pageId: string, change: Pick<BranchSchedule, 'days' | 'hours'>): Promise<void> {
  await updatePageIn(getEnv().NOTION_SCHEDULE_DATA_SOURCE_ID, pageId, fromBranchSchedule(change))
  revalidateTag(NOTION_TAGS.schedule, 'max')
}

export async function createClosure(closure: Omit<Closure, 'notionPageId'>): Promise<void> {
  await (
    await notion()
  ).pages.create({
    parent: { data_source_id: await dataSourceOf(getEnv().NOTION_CLOSURES_DATA_SOURCE_ID), type: 'data_source_id' },
    properties: fromClosure(closure) as PageProperties,
  })
  revalidateTag(NOTION_TAGS.closures, 'max')
}

export async function setClosureActive(pageId: string, isActive: boolean): Promise<void> {
  await updatePageIn(getEnv().NOTION_CLOSURES_DATA_SOURCE_ID, pageId, fromClosureActive(isActive))
  revalidateTag(NOTION_TAGS.closures, 'max')
}

export async function updateBookingStatus(bookingsDataSourceId: string, pageId: string, status: BookingStatus): Promise<void> {
  await updatePageIn(bookingsDataSourceId, pageId, fromBookingStatus(status))
}

export async function updateBookingProgress(
  bookingsDataSourceId: string,
  pageId: string,
  change: { status?: BookingStatus; outcome?: Exclude<OperationOutcome, 'unknown'> },
): Promise<void> {
  await updatePageIn(bookingsDataSourceId, pageId, {
    ...(change.status && fromBookingStatus(change.status)),
    ...(change.outcome && fromOutcome(change.outcome)),
  })
}

export async function createBooking(bookingsDataSourceId: string, fields: BookingFields, registrar: string | null): Promise<string> {
  const page = await (
    await notion()
  ).pages.create({
    parent: { data_source_id: await dataSourceOf(bookingsDataSourceId), type: 'data_source_id' },
    properties: withRegistrar(fromBookingFields(fields), registrar) as PageProperties,
  })
  return page.id
}

export async function updateBooking(bookingsDataSourceId: string, pageId: string, fields: BookingFields): Promise<void> {
  await updatePageIn(bookingsDataSourceId, pageId, fromBookingFields(fields))
}

// Notion keeps a trashed page for 30 days, so a copy removed by mistake can still be restored from the sheet's trash.
export async function trashBooking(bookingsDataSourceId: string, pageId: string): Promise<void> {
  await trashPageIn(bookingsDataSourceId, pageId)
}

async function trashPageIn(dataSourceId: string, pageId: string): Promise<void> {
  if (!(await retrievePageIn(pageId, dataSourceId))) throw new ForeignPageError(pageId)
  await (await notion()).pages.update({ page_id: pageId, in_trash: true })
}

async function createPageIn(dataSourceId: string, properties: unknown): Promise<string> {
  const page = await (
    await notion()
  ).pages.create({ parent: { data_source_id: await dataSourceOf(dataSourceId), type: 'data_source_id' }, properties: properties as PageProperties })
  return page.id
}

export type LedgerSheet = 'expense' | 'funding'

const ledgerSource = (sheet: LedgerSheet) => (sheet === 'expense' ? getEnv().NOTION_EXPENSES_DATA_SOURCE_ID : getEnv().NOTION_FUNDING_DATA_SOURCE_ID)

// A new entry fills the month's first blank row, as it would be typed by hand, and is linked to the month in
// «Yearly summary» so it counts in the month's total. With a page id, the page is first proven to belong to that sheet.
async function saveLedgerRow(
  sheet: LedgerSheet,
  properties: unknown,
  fields: { monthName: string; date: string | null },
  pageId?: string,
): Promise<string> {
  const source = ledgerSource(sheet)
  if (pageId) {
    await updatePageIn(source, pageId, properties)
    return pageId
  }
  const target = await blankRowFor(source, fields.monthName)
  if (target) await updatePageIn(source, target, properties)
  const saved = target ?? (await createPageIn(source, properties))
  await linkToMonthSummary(source, saved, fields.monthName, fields.date || null)
  return saved
}

export async function saveExpense(fields: ExpenseFields, pageId?: string): Promise<string> {
  return saveLedgerRow('expense', fromExpenseFields(fields), fields, pageId)
}

export async function saveFunding(fields: FundingFields, pageId?: string): Promise<string> {
  return saveLedgerRow('funding', fromFundingFields(fields), fields, pageId)
}

// Notion keeps the trashed row for 30 days, so a row removed by mistake can be restored from the sheet's trash.
export async function trashLedgerRow(sheet: LedgerSheet, pageId: string): Promise<void> {
  await trashPageIn(ledgerSource(sheet), pageId)
}

export async function patchExpense(pageId: string, patch: Parameters<typeof fromExpensePatch>[0]): Promise<void> {
  await updatePageIn(ledgerSource('expense'), pageId, fromExpensePatch(patch))
}
