import type { PayloadRequest } from 'payload'

import { isWaiting } from '@/domain/publish-time'
import { PLATFORM_NAME } from '@/lib/social/platforms'
import type { Home, Media, SiteSetting } from '@/payload-types'

import { formatDateTime } from '../../labels'
import { Icon, type IconName } from '../../shell/Icon'
import { Pill } from '../../ui/Status'

export const PARAM_KEYS = [
  'error',
  'pull',
  'imported',
  'published',
  'unpublished',
  'scheduled',
  'refreshed',
  'deleted',
  'reel',
  'preview',
  'platform',
  'from',
  'to',
  'find',
] as const

export const TABS = [
  { id: 'hero', label: 'الواجهة' },
  { id: 'counters', label: 'العدادات' },
  { id: 'specialties', label: 'التخصصات' },
  { id: 'reels', label: 'الريلز' },
  { id: 'results', label: 'النتائج' },
  { id: 'doctor', label: 'عن الدكتور' },
  { id: 'footer', label: 'الفوتر' },
  { id: 'articles', label: 'المقالات' },
  { id: 'sections', label: 'أقسام وصفحات' },
] as const

export type TabId = (typeof TABS)[number]['id']

export type Params = Partial<Record<(typeof PARAM_KEYS)[number], string>>

export type Context = { req: PayloadRequest; admin: string; home: Home; site: SiteSetting; today: string; params: Params }

export const REEL_SOURCE: Record<string, string> = { upload: 'رفع مباشر', ...PLATFORM_NAME }

function mediaUrl(media: number | Media | null | undefined): string | null {
  return typeof media === 'object' && media ? (media.thumbnailURL ?? media.url ?? null) : null
}

export function Thumb({ media, icon, tall, blur }: { media?: number | Media | null; icon: IconName; tall?: boolean; blur?: boolean }) {
  const url = mediaUrl(media)
  const classes = ['gz-thumb', tall && 'gz-thumb--tall', blur && 'gz-thumb--blur'].filter(Boolean).join(' ')
  return <span className={classes}>{url ? <img src={url} alt="" loading="lazy" /> : <Icon name={icon} />}</span>
}

export function titleOf(value: unknown, key: string): string {
  return typeof value === 'object' && value && key in value ? String((value as Record<string, unknown>)[key] ?? '') : ''
}

export function NewButton({ href, label }: { href: string; label: string }) {
  return (
    <a className="gz-btn gz-btn--book gz-btn--sm" href={href}>
      <Icon name="plus" />
      {label}
    </a>
  )
}

export function PublishState({ status, publishAt }: { status?: 'draft' | 'published' | null; publishAt?: string | null }) {
  if (status === 'published' && publishAt && isWaiting(publishAt)) return <Pill tone="info">ينزل {formatDateTime(publishAt)}</Pill>
  return status === 'published' ? <Pill tone="ok">منشور</Pill> : <Pill>مسودة</Pill>
}
