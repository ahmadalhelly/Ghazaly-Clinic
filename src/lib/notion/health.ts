import { APIErrorCode, isNotionClientError } from '@notionhq/client'

import { notion, NotionNotConnectedError } from './client'

export type NotionHealth = { state: 'ok'; botName: string } | { state: 'missing' | 'unauthorized' | 'unshared' | 'unreachable' }

export async function checkNotion(bookingsDataSourceId?: string | null): Promise<NotionHealth> {
  try {
    const client = await notion()
    const bot = await client.users.me({})
    if (bookingsDataSourceId) await client.dataSources.retrieve({ data_source_id: bookingsDataSourceId })
    return { state: 'ok', botName: bot.name ?? 'Integration' }
  } catch (error) {
    if (error instanceof NotionNotConnectedError) return { state: 'missing' }
    if (isNotionClientError(error) && error.code === APIErrorCode.Unauthorized) return { state: 'unauthorized' }
    if (isNotionClientError(error) && error.code === APIErrorCode.ObjectNotFound) return { state: 'unshared' }
    return { state: 'unreachable' }
  }
}
