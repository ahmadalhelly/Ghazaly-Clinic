import { APIError, type CollectionBeforeOperationHook } from 'payload'

const MB = 1024 * 1024

// Phone photos and PDFs stay well under this; only videos need the global 50 MB cap.
const MAX_BYTES_BY_KIND: Record<string, number> = { image: 15 * MB, application: 15 * MB, video: 50 * MB }

export function uploadTooLarge(mimetype: string, size: number): number | null {
  const limit = MAX_BYTES_BY_KIND[mimetype.split('/')[0] ?? ''] ?? 15 * MB
  return size > limit ? limit : null
}

// Re-stamping a file already in the library re-encodes the stored original, so it is not a new upload.
export const limitUploadSize: CollectionBeforeOperationHook = ({ args, operation, req, context }) => {
  const file = req.file
  if ((operation !== 'create' && operation !== 'update') || !file || context.restamping) return args
  const limit = uploadTooLarge(file.mimetype, file.size)
  if (limit !== null) throw new APIError(`الملف أكبر من ${limit / MB} ميجا. صغّره وارفعه تاني.`, 413, undefined, true)
  return args
}
