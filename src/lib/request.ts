// The first X-Forwarded-For entries are whatever the visitor sent; the last one is added by Traefik,
// the only hop in front of the app, so it is the one address a visitor can't choose.
// If Cloudflare's proxy is ever switched on, this has to read CF-Connecting-IP instead.
export function clientIp(headers: Headers): string {
  return headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
}

export function isSameOrigin(headers: Headers, siteUrl: string): boolean {
  const origin = headers.get('origin')
  return origin !== null && origin === new URL(siteUrl).origin
}
