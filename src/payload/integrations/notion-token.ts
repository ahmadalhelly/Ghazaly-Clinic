import type { Payload } from 'payload'

import { getEnv } from '@/lib/env'
import { setNotionTokenSource } from '@/lib/notion/client'

import { cachedNotionToken, rememberNotionToken } from './notion-token-cache'

async function readToken(payload: Payload): Promise<string | null> {
  const integrations = await payload.findGlobal({ slug: 'integrations', depth: 0, overrideAccess: true, context: { revealSecrets: true } })
  return integrations.notionToken?.trim() || getEnv().NOTION_TOKEN?.trim() || null
}

export function connectNotionToken(payload: Payload): void {
  setNotionTokenSource(async () => {
    const hit = cachedNotionToken()
    if (hit) return hit.token
    const token = await readToken(payload)
    rememberNotionToken(token)
    return token
  })
}
