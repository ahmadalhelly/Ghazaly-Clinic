'use server'

import { cookies } from 'next/headers'

import { getEnv } from '@/lib/env'

import { isTheme, THEME_COOKIE, type Theme } from './theme'

const ONE_YEAR_S = 60 * 60 * 24 * 365

export async function setTheme(theme: Theme): Promise<void> {
  if (!isTheme(theme)) return
  const jar = await cookies()
  jar.set(THEME_COOKIE, theme, { httpOnly: true, sameSite: 'lax', secure: getEnv().SITE_URL.startsWith('https://'), path: '/', maxAge: ONE_YEAR_S })
}
