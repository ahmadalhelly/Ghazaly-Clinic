import { Client, collectPaginatedAPI, isFullPage } from '@notionhq/client'

import { getEnv } from '@/lib/env'

import type { NotionPage } from './read-property'

export class NotionNotConnectedError extends Error {
  constructor() {
    super('notion token missing')
  }
}

type TokenSource = () => Promise<string | null>

const NOTION_TOKEN_PATTERN = /^(ntn_|secret_)[A-Za-z0-9]{20,}$/

export function looksLikeNotionToken(value: string | null | undefined): value is string {
  return typeof value === 'string' && NOTION_TOKEN_PATTERN.test(value.trim())
}

let tokenSource: TokenSource = async () => getEnv().NOTION_TOKEN ?? null
let cached: { token: string; client: Client } | undefined

// The token lives in the dashboard's integrations screen; Payload registers the reader at boot.
export function setNotionTokenSource(source: TokenSource): void {
  tokenSource = source
  cached = undefined
}

export async function notion(): Promise<Client> {
  const token = (await tokenSource())?.trim()
  if (!looksLikeNotionToken(token)) throw new NotionNotConnectedError()
  if (cached?.token !== token) cached = { token, client: new Client({ auth: token }) }
  return cached.client
}

type QueryArgs = Omit<Parameters<Client['dataSources']['query']>[0], 'data_source_id' | 'start_cursor'>

export async function queryAll(dataSourceId: string, args: QueryArgs = {}): Promise<NotionPage[]> {
  const client = await notion()
  const rows = await collectPaginatedAPI(client.dataSources.query, { data_source_id: dataSourceId, ...args })
  // The SDK's property union is far wider than what the mappers read; read-property narrows it by `type`.
  return rows.filter(isFullPage) as unknown as NotionPage[]
}

// Page ids reach the server from forms, so every write first proves the page lives in the expected database.
export async function retrievePageIn(pageId: string, dataSourceId: string): Promise<NotionPage | null> {
  const page = await (await notion()).pages.retrieve({ page_id: pageId })
  if (!isFullPage(page) || page.parent.type !== 'data_source_id') return null
  if (page.parent.data_source_id.replaceAll('-', '') !== dataSourceId.replaceAll('-', '')) return null
  return page as unknown as NotionPage
}
