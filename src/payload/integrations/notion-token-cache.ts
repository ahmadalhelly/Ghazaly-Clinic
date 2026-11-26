const CACHE_MS = 60_000

let cache: { token: string | null; at: number } | undefined

export function forgetNotionToken(): void {
  cache = undefined
}

export function cachedNotionToken(): { token: string | null } | undefined {
  return cache && Date.now() - cache.at < CACHE_MS ? cache : undefined
}

export function rememberNotionToken(token: string | null): void {
  cache = { token, at: Date.now() }
}
