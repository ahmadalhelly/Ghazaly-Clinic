export type Theme = 'light' | 'dark'

export const THEME_COOKIE = 'gz-theme'

export const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark'
