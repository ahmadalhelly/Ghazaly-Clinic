export type Social = { key: 'facebook' | 'instagram' | 'tiktok' | 'youtube'; label: string; href: string }

type Handles = { facebook?: string | null; instagram?: string | null; tiktok?: string | null; youtube?: string | null }

const HANDLE = /^@?([A-Za-z0-9._]{2,30})$/

// The dashboard stores handles as typed ("@ghazaly.clinic"); anything that is not a plain handle is left out.
function fromHandle(value: string | null | undefined, toUrl: (handle: string) => string): string | null {
  const match = value?.trim().match(HANDLE)
  return match?.[1] ? toUrl(match[1]) : null
}

export function socialLinks(handles: Handles): Social[] {
  const facebook = handles.facebook?.trim()
  const links: (Social | null)[] = [
    facebook && /^https:\/\/(www\.)?facebook\.com\/[\w.-]+\/?$/.test(facebook) ? { key: 'facebook', label: 'فيسبوك', href: facebook } : null,
    withHref(
      'instagram',
      'إنستجرام',
      fromHandle(handles.instagram, (h) => `https://www.instagram.com/${h}`),
    ),
    withHref(
      'tiktok',
      'تيك توك',
      fromHandle(handles.tiktok, (h) => `https://www.tiktok.com/@${h}`),
    ),
    withHref(
      'youtube',
      'يوتيوب',
      fromHandle(handles.youtube, (h) => `https://www.youtube.com/@${h}`),
    ),
  ]
  return links.filter((link): link is Social => link !== null)
}

function withHref(key: Social['key'], label: string, href: string | null): Social | null {
  return href ? { key, label, href } : null
}
