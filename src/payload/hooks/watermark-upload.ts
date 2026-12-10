import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, CollectionBeforeOperationHook } from 'payload'

import { dropOriginal, keepOriginal } from '@/features/watermark/originals'
import { restampOne } from '@/features/watermark/restamp'
import { loadWatermark, wantsMark } from '@/features/watermark/settings'
import { stampImage } from '@/features/watermark/stamp'
import { logger } from '@/lib/logger'
import type { Media } from '@/payload-types'

type Upload = { data: Buffer; mimetype: string; name: string; size: number }

// Some clients label images as application/octet-stream, so the file name counts too; sharp has the final say.
const looksLikeImage = (file: Upload) => file.mimetype.startsWith('image/') || /\.(jpe?g|png|webp|avif)$/i.test(file.name)

export const stampUpload: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  const file = req.file as Upload | undefined
  if ((operation !== 'create' && operation !== 'update') || !file?.data?.length || !looksLikeImage(file)) return args

  const incoming = (args.data ?? {}) as Partial<Media>
  const id = 'id' in args ? (args.id as number | string | undefined) : undefined
  const stored = operation === 'update' && id ? await req.payload.findByID({ collection: 'media', id, depth: 0, overrideAccess: true, req }) : null
  const target = { purpose: incoming.purpose ?? stored?.purpose, noWatermark: incoming.noWatermark ?? stored?.noWatermark }
  // Consent forms are patient records: no extra copy of them is ever written.
  if (target.purpose === 'consent') return args

  req.context.cleanUpload = file.data
  const settings = await loadWatermark(req.payload)
  if (!settings.enabled || !wantsMark(target)) return args

  const stamped = await stampImage(file.data, settings).catch((error: unknown) => {
    logger.warn('watermark skipped', { error: String(error) })
    return null
  })
  if (stamped) req.file = { ...file, data: stamped, size: stamped.length }
  return args
}

export const keepCleanCopy: CollectionAfterChangeHook<Media> = async ({ doc, previousDoc, operation, context, req }) => {
  const clean = context.cleanUpload
  if (Buffer.isBuffer(clean)) {
    delete context.cleanUpload
    await keepOriginal(doc.id, clean)
    return doc
  }
  if (doc.purpose === 'consent') {
    await dropOriginal(doc.id)
    return doc
  }
  const switched = previousDoc?.noWatermark !== doc.noWatermark || previousDoc?.purpose !== doc.purpose
  if (operation === 'update' && switched && !context.restamping) {
    void restampOne(req.payload, doc.id).catch((error: unknown) => logger.warn('watermark refresh failed', { id: doc.id, error: String(error) }))
  }
  return doc
}

export const dropCleanCopy: CollectionAfterDeleteHook<Media> = async ({ doc }) => {
  await dropOriginal(doc.id)
}
