import { getEnv } from '@/lib/env'

export type TokenSource = () => Promise<string | null>

const NOTION_TOKEN_PATTERN = /^(ntn_|secret_)[A-Za-z0-9]{20,}$/

export function looksLikeNotionToken(value: string | null | undefined): value is string {
  return typeof value === 'string' && NOTION_TOKEN_PATTERN.test(value.trim())
}

const TOKEN_TTL_MS = 60_000

type NotionState = {
  source: TokenSource
  token?: { value: string | null; at: number }
}

// Next loads each route as its own bundle, so module-level variables are not shared between them.
// The token source is registered once at Payload boot and must be visible to every route.
const STATE_KEY = Symbol.for('ghazaly.notion')

function state(): NotionState {
  const scope = globalThis as typeof globalThis & { [STATE_KEY]?: NotionState }
  scope[STATE_KEY] ??= { source: async () => getEnv().NOTION_TOKEN ?? null }
  return scope[STATE_KEY]
}

export function setNotionTokenSource(source: TokenSource): void {
  const current = state()
  current.source = source
  current.token = undefined
}

export function forgetNotionToken(): void {
  state().token = undefined
}

export async function currentToken(): Promise<string | null> {
  const current = state()
  if (current.token && Date.now() - current.token.at < TOKEN_TTL_MS) return current.token.value
  const value = (await current.source())?.trim() || null
  current.token = { value, at: Date.now() }
  return value
}
