import { revalidateTag } from 'next/cache'

import type { BranchSchedule } from '@/domain/branch'
import type { BookingFields, BookingStatus, OperationOutcome } from '@/domain/booking'
import type { Closure } from '@/domain/closure'
import { getEnv } from '@/lib/env'

import { dataSourceOf, notion, retrievePageIn } from './client'
import { fromBookingFields, fromBookingStatus, fromBranchSchedule, fromClosure, fromClosureActive, fromOutcome, withRegistrar } from './mappers'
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
  if (!(await retrievePageIn(pageId, bookingsDataSourceId))) throw new ForeignPageError(pageId)
  await (await notion()).pages.update({ page_id: pageId, in_trash: true })
}
