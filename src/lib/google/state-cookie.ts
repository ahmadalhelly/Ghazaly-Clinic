import { getEnv } from '@/lib/env'

// Lax, not Strict: Google sends the user back with a cross-site top-level GET, which Strict would drop.
export function stateCookieOptions(maxAgeSeconds: number) {
  return { path: '/api/google', maxAge: maxAgeSeconds, httpOnly: true, sameSite: 'lax', secure: getEnv().SITE_URL.startsWith('https://') } as const
}

export function stateCookie(name: string, value: string, maxAgeSeconds: number): string {
  const options = stateCookieOptions(maxAgeSeconds)
  return `${name}=${value}; Path=${options.path}; Max-Age=${options.maxAge}; HttpOnly; SameSite=Lax${options.secure ? '; Secure' : ''}`
}

export function readCookie(header: string | null, name: string): string | undefined {
  return header
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1)
}
