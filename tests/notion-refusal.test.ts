import { APIErrorCode, APIResponseError } from '@notionhq/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { notionRefusal } from '@/lib/notion/client'

const notFound = (id: string) =>
  new APIResponseError({
    code: APIErrorCode.ObjectNotFound,
    status: 404,
    message: `Could not find database with ID: ${id}.`,
    headers: {},
    rawBodyText: '',
    additional_data: undefined,
    request_id: undefined,
  })

describe('notion refusal', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('names the table the integration was never added to', () => {
    vi.stubEnv('DATABASE_URL', 'postgres://localhost/test')
    vi.stubEnv('PAYLOAD_SECRET', 'x'.repeat(32))
    vi.stubEnv('SITE_URL', 'https://example.test')
    vi.stubEnv('NOTION_SCHEDULE_DATA_SOURCE_ID', '00000000-0000-4000-8000-000000000001')
    vi.stubEnv('NOTION_PRICES_DATA_SOURCE_ID', '00000000-0000-4000-8000-000000000002')
    vi.stubEnv('NOTION_CLOSURES_DATA_SOURCE_ID', 'e0bddb98-e0a1-41aa-bbfe-dc40ace0c58c')
    expect(notionRefusal(notFound('e0bddb98-e0a1-41aa-bbfe-dc40ace0c58c'))).toContain('«أيام الإجازات»')
  })

  it('ignores errors that do not come from Notion', () => {
    expect(notionRefusal(new Error('boom'))).toBeNull()
  })
})
