import type { Appearance } from '@/payload-types'

const HEX = /^#[0-9a-f]{6}$/i

const DEFAULTS = {
  light: { background: '#f4f1ec', text: '#141210', accent: '#7a5a36' },
  dark: { background: '#0b0b0c', text: '#f3efe8', accent: '#d4b88c' },
} as const

const DEFAULT_BLUR = 22

type Palette = Appearance['light']

function overrides(palette: Palette, defaults: (typeof DEFAULTS)[keyof typeof DEFAULTS]): string {
  const vars: string[] = []
  const pick = (value: string | null | undefined, fallback: string) => {
    const hex = value?.trim().toLowerCase()
    return hex && HEX.test(hex) && hex !== fallback ? hex : null
  }
  const background = pick(palette?.background, defaults.background)
  const text = pick(palette?.text, defaults.text)
  const accent = pick(palette?.accent, defaults.accent)
  if (background) vars.push(`--color-bg:${background}`)
  if (text) vars.push(`--color-ink:${text}`)
  if (accent) vars.push(`--color-accent:${accent}`, `--color-accent-hover:color-mix(in srgb,${accent} 82%,var(--color-ink))`)
  return vars.join(';')
}

// Colours changed in the dashboard override the design tokens; only validated hex values reach the CSS.
export function themeStyle(appearance: Appearance): string {
  const light = overrides(appearance.light, DEFAULTS.light)
  const dark = overrides(appearance.dark, DEFAULTS.dark)
  const blur = appearance.glassBlur
  const rules: string[] = []
  if (typeof blur === 'number' && blur !== DEFAULT_BLUR && blur >= 8 && blur <= 32) {
    rules.push(`:root{--blur-glass:${Math.round(blur)}px;--blur-glass-strong:${Math.round(blur) + 4}px}`)
  }
  if (light) rules.push(`:root{${light}}`)
  if (dark) {
    rules.push(`@media (prefers-color-scheme:dark){:root:not([data-theme=light]){${dark}}}`)
    rules.push(`:root[data-theme=dark]{${dark}}`)
  }
  return rules.join('\n')
}
