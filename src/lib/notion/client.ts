import { APIErrorCode, Client, collectPaginatedAPI, isFullPage, isNotionClientError } from '@notionhq/client'

import { getEnv } from '@/lib/env'

import type { NotionPage } from './read-property'
import { currentToken, looksLikeNotionToken } from './token'

const CLIENT_KEY = Symbol.for('ghazaly.notion.client')
const SOURCES_KEY = Symbol.for('ghazaly.notion.dataSources')

export class NotionNotConnectedError extends Error {
  constructor() {
    super('notion token missing')
  }
}

export async function notion(): Promise<Client> {
  const token = await currentToken()
  if (!looksLikeNotionToken(token)) throw new NotionNotConnectedError()
  const scope = globalThis as typeof globalThis & { [CLIENT_KEY]?: { token: string; client: Client } }
  if (scope[CLIENT_KEY]?.token !== token) scope[CLIENT_KEY] = { token, client: new Client({ auth: token }) }
  return scope[CLIENT_KEY].client
}

function resolvedSources(): Map<string, string> {
  const scope = globalThis as typeof globalThis & { [SOURCES_KEY]?: Map<string, string> }
  scope[SOURCES_KEY] ??= new Map()
  return scope[SOURCES_KEY]
}

// The id in a Notion link belongs to the database, while the API reads its data source.
// Either one is accepted and the data source id is remembered for the rest of the process.
export async function dataSourceOf(id: string): Promise<string> {
  const known = resolvedSources().get(id)
  if (known) return known
  const client = await notion()
  let resolved = id
  try {
    await client.dataSources.retrieve({ data_source_id: id })
  } catch (error) {
    if (!isNotionClientError(error) || error.code !== APIErrorCode.ObjectNotFound) throw error
    const database = await client.databases.retrieve({ database_id: id }).catch(() => null)
    const first = database && 'data_sources' in database ? database.data_sources[0]?.id : undefined
    if (!first) throw error
    resolved = first
  }
  resolvedSources().set(id, resolved)
  return resolved
}

type QueryArgs = Omit<Parameters<Client['dataSources']['query']>[0], 'data_source_id' | 'start_cursor'>

export async function queryAll(dataSourceId: string, args: QueryArgs = {}): Promise<NotionPage[]> {
  const client = await notion()
  const rows = await collectPaginatedAPI(client.dataSources.query, { data_source_id: await dataSourceOf(dataSourceId), ...args })
  // The SDK's property union is far wider than what the mappers read; read-property narrows it by `type`.
  return rows.filter(isFullPage) as unknown as NotionPage[]
}

// Page ids reach the server from forms, so every write first proves the page lives in the expected database.
export async function retrievePageIn(pageId: string, dataSourceId: string): Promise<NotionPage | null> {
  const page = await (await notion()).pages.retrieve({ page_id: pageId })
  if (!isFullPage(page) || page.parent.type !== 'data_source_id') return null
  const expected = await dataSourceOf(dataSourceId)
  if (page.parent.data_source_id.replaceAll('-', '') !== expected.replaceAll('-', '')) return null
  return page as unknown as NotionPage
}

const UUID = /[0-9a-f]{8}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{4}-?[0-9a-f]{12}/i

const compact = (id: string) => id.replace(/-/g, '').toLowerCase()

function tableNamed(message: string): string {
  const id = message.match(UUID)?.[0]
  if (!id) return 'الجدول ده'
  const env = getEnv()
  const names = [
    [env.NOTION_CLOSURES_DATA_SOURCE_ID, '«أيام الإجازات»'],
    [env.NOTION_SCHEDULE_DATA_SOURCE_ID, '«مواعيد العيادات»'],
    [env.NOTION_PRICES_DATA_SOURCE_ID, '«الأسعار»'],
  ] as const
  return names.find(([known]) => compact(known) === compact(id))?.[1] ?? 'الجدول ده'
}

// Notion answers "not found" both for a wrong id and for a table the integration was never added to; the second is the usual cause.
export function notionRefusal(error: unknown): string | null {
  if (!isNotionClientError(error)) return null
  if (error.code !== APIErrorCode.ObjectNotFound) return error.message
  return `جدول ${tableNamed(error.message)} مش متشارك مع الـ integration بتاع الموقع. افتحه في نوشن، ومن ⋯ فوق اختار Connections وضيف الـ integration.`
}
