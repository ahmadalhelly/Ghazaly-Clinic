import type { Payload } from 'payload'

import { getEnv } from '@/lib/env'
import { setNotionTokenSource } from '@/lib/notion/token'

export function connectNotionToken(payload: Payload): void {
  setNotionTokenSource(async () => {
    const integrations = await payload.findGlobal({ slug: 'integrations', depth: 0, overrideAccess: true, context: { revealSecrets: true } })
    return integrations.notionToken?.trim() || getEnv().NOTION_TOKEN?.trim() || null
  })
}
