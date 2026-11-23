import { Client, collectPaginatedAPI, isFullPage } from '@notionhq/client'

import { getEnv } from '@/lib/env'

import type { NotionPage } from './read-property'

let client: Client | undefined

export function notion(): Client {
  client ??= new Client({ auth: getEnv().NOTION_TOKEN })
  return client
}

type QueryArgs = Omit<Parameters<Client['dataSources']['query']>[0], 'data_source_id' | 'start_cursor'>

export async function queryAll(dataSourceId: string, args: QueryArgs = {}): Promise<NotionPage[]> {
  const client = notion()
  const rows = await collectPaginatedAPI(client.dataSources.query, { data_source_id: dataSourceId, ...args })
  // The SDK's property union is far wider than what the mappers read; read-property narrows it by `type`.
  return rows.filter(isFullPage) as unknown as NotionPage[]
}

// Page ids reach the server from forms, so every write first proves the page lives in the expected database.
export async function retrievePageIn(pageId: string, dataSourceId: string): Promise<NotionPage | null> {
  const page = await notion().pages.retrieve({ page_id: pageId })
  if (!isFullPage(page) || page.parent.type !== 'data_source_id') return null
  if (page.parent.data_source_id.replaceAll('-', '') !== dataSourceId.replaceAll('-', '')) return null
  return page as unknown as NotionPage
}
