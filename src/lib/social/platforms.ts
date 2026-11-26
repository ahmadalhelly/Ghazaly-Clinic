export type ReelPlatform = 'facebook' | 'instagram' | 'tiktok' | 'youtube'

const HOSTS: Record<ReelPlatform, string[]> = {
  facebook: ['facebook.com', 'fb.watch'],
  instagram: ['instagram.com'],
  tiktok: ['tiktok.com'],
  youtube: ['youtube.com', 'youtu.be'],
}

export const PLATFORM_NAME: Record<ReelPlatform, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  tiktok: 'TikTok',
  youtube: 'YouTube',
}

export function platformOf(raw: string): ReelPlatform | null {
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:') return null
    const host = url.hostname.toLowerCase()
    const entry = Object.entries(HOSTS).find(([, hosts]) => hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`)))
    return (entry?.[0] as ReelPlatform | undefined) ?? null
  } catch {
    return null
  }
}
