import { revalidateTag } from 'next/cache'

import type { BranchSchedule } from '@/domain/branch'
import type { BookingStatus } from '@/domain/booking'
import type { Closure } from '@/domain/closure'
import { weekdayOf } from '@/lib/dates'
import { getEnv } from '@/lib/env'

import { notion, retrievePageIn } from './client'
import { fromBookingStatus, fromBranchSchedule, fromClosure, fromClosureActive, fromNewBooking, type NewBooking } from './mappers'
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
  await (await notion()).pages.create({
    parent: { data_source_id: getEnv().NOTION_CLOSURES_DATA_SOURCE_ID, type: 'data_source_id' },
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

export async function createBooking(bookingsDataSourceId: string, booking: NewBooking): Promise<string> {
  const page = await (await notion()).pages.create({
    parent: { data_source_id: bookingsDataSourceId, type: 'data_source_id' },
    properties: fromNewBooking(booking, weekdayOf(booking.date)) as PageProperties,
  })
  return page.id
}
