import sharp from 'sharp'

export const PHOTO_MAX_BYTES = 900 * 1024
const ACCEPTED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/avif'])
const SIZE = 256

// Re-encoding drops EXIF (location, camera) and anything that isn't pixels, whatever the phone sent.
export async function encodeStaffPhoto(file: File): Promise<string | null> {
  if (!ACCEPTED.has(file.type) || file.size === 0 || file.size > PHOTO_MAX_BYTES) return null
  try {
    const output = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000 })
      .rotate()
      .resize(SIZE, SIZE, { fit: 'cover', position: 'attention' })
      .webp({ quality: 82 })
      .toBuffer()
    return output.toString('base64')
  } catch {
    return null
  }
}
