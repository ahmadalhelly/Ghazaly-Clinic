import type { Payload } from 'payload'

import { WATERMARK_POSITIONS, WATERMARK_TONES, type WatermarkSettings } from '@/domain/watermark'

const pick = <T extends string>(options: readonly T[], value: unknown, fallback: T): T => (options.includes(value as T) ? (value as T) : fallback)

const within = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback

export async function loadWatermark(payload: Payload): Promise<WatermarkSettings> {
  const doc = await payload.findGlobal({ slug: 'watermark', depth: 0, overrideAccess: true })
  return {
    enabled: doc.enabled === true,
    tone: pick(WATERMARK_TONES, doc.tone, 'auto'),
    position: pick(WATERMARK_POSITIONS, doc.position, 'bottomLeft'),
    sizePercent: within(doc.sizePercent, 5, 40, 18),
    opacityPercent: within(doc.opacityPercent, 10, 100, 60),
    marginPercent: within(doc.marginPercent, 0, 10, 3),
    minWidth: within(doc.minWidth, 0, 4000, 400),
  }
}

export const STAMPED_PURPOSES = new Set(['site', 'caseStudy'])

export function wantsMark(doc: { purpose?: string | null; noWatermark?: boolean | null; mimeType?: string | null }): boolean {
  return STAMPED_PURPOSES.has(doc.purpose ?? 'site') && doc.noWatermark !== true
}
