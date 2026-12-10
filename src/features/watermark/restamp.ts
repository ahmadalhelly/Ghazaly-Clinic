import { readFile } from 'node:fs/promises'
import path from 'node:path'

import type { Payload } from 'payload'
import sharp from 'sharp'

import { logger } from '@/lib/logger'

import { keepOriginal, readOriginal } from './originals'

const MIME: Record<string, string> = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif' }

// Runs the clean copy back through the upload pipeline, so the current watermark settings (or none) apply
// to the main file and every size at once. Images uploaded before watermarking existed are their own clean copy.
export async function restampOne(payload: Payload, id: number): Promise<boolean> {
  const doc = await payload.findByID({ collection: 'media', id, depth: 0, overrideAccess: true })
  if (!doc.filename || !doc.mimeType?.startsWith('image/') || doc.purpose === 'consent') return false

  let source = await readOriginal(id)
  if (!source) {
    source = await readFile(path.join(process.cwd(), 'media', path.basename(doc.filename)))
    await keepOriginal(id, source)
  }
  const { format } = await sharp(source).metadata()
  const mimetype = format ? MIME[format] : undefined
  if (!mimetype) return false

  await payload.update({
    collection: 'media',
    id,
    data: {},
    file: { data: source, mimetype, name: doc.filename, size: source.length },
    overwriteExistingFiles: true,
    overrideAccess: true,
    context: { skipAudit: true, restamping: true },
  })
  return true
}

export type RestampProgress = { running: boolean; done: number; failed: number; total: number; finishedAt: string | null }

const progress: RestampProgress = { running: false, done: 0, failed: 0, total: 0, finishedAt: null }

export const restampProgress = (): RestampProgress => ({ ...progress })

// One pass at a time in this process; the page polls the counters while it runs.
export async function restampAll(payload: Payload): Promise<boolean> {
  if (progress.running) return false
  const { docs } = await payload.find({
    collection: 'media',
    where: { mimeType: { like: 'image/' }, purpose: { not_equals: 'consent' } },
    pagination: false,
    depth: 0,
    select: {},
    overrideAccess: true,
  })
  Object.assign(progress, { running: true, done: 0, failed: 0, total: docs.length, finishedAt: null })

  void (async () => {
    for (const { id } of docs) {
      try {
        if (await restampOne(payload, id)) progress.done++
        else progress.total--
      } catch (error) {
        progress.failed++
        logger.warn('watermark refresh failed', { id, error: String(error) })
      }
    }
    Object.assign(progress, { running: false, finishedAt: new Date().toISOString() })
  })()
  return true
}
