// The VPS reverse proxy (Caddy/Nginx) overwrites X-Forwarded-For, so its first entry is the client.
export function clientIp(headers: Headers): string {
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown'
}

export function isSameOrigin(headers: Headers, siteUrl: string): boolean {
  const origin = headers.get('origin')
  return origin !== null && origin === new URL(siteUrl).origin
}
