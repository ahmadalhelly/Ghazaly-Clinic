import path from 'node:path'

import sharp, { type FormatEnum, type OverlayOptions } from 'sharp'

import type { WatermarkPosition, WatermarkSettings } from '@/domain/watermark'

const LOGO = {
  light: path.join(process.cwd(), 'public/images/logo-white.webp'),
  dark: path.join(process.cwd(), 'public/images/logo-black.webp'),
}

const KEEP_FORMAT = new Set<string>(['jpeg', 'png', 'webp', 'avif'])

type Box = { left: number; top: number; width: number; height: number }

function placement(position: Exclude<WatermarkPosition, 'tiled'>, image: { width: number; height: number }, mark: { width: number; height: number }, margin: number): Box {
  const right = image.width - mark.width - margin
  const bottom = image.height - mark.height - margin
  const corners: Record<typeof position, [number, number]> = {
    topLeft: [margin, margin],
    topRight: [right, margin],
    bottomLeft: [margin, bottom],
    bottomRight: [right, bottom],
    center: [(image.width - mark.width) / 2, (image.height - mark.height) / 2],
  }
  const [left, top] = corners[position]
  return { left: Math.max(0, Math.round(left)), top: Math.max(0, Math.round(top)), width: mark.width, height: mark.height }
}

async function isBright(image: Buffer, box: Box | null): Promise<boolean> {
  // stats() reads the input, not the pipeline, so the crop has to be materialized first.
  const region = box ? await sharp(image).extract(box).toBuffer() : image
  const { channels } = await sharp(region).stats()
  const [red = 0, green = red, blue = red] = channels.map((channel) => channel.mean)
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 150
}

async function logo(tone: 'light' | 'dark', width: number, opacity: number): Promise<{ data: Buffer; width: number; height: number }> {
  const { data, info } = await sharp(LOGO[tone])
    .resize({ width })
    .ensureAlpha()
    .composite([{ input: Buffer.from([255, 255, 255, Math.round(255 * opacity)]), raw: { width: 1, height: 1, channels: 4 }, tile: true, blend: 'dest-in' }])
    .png()
    .toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

// Returns null when the image is too small to mark or in a format sharp can't rewrite; the upload then goes through untouched.
export async function stampImage(input: Buffer, settings: WatermarkSettings): Promise<Buffer | null> {
  const { data: image, info } = await sharp(input, { failOn: 'none' }).autoOrient().toBuffer({ resolveWithObject: true })
  if (!KEEP_FORMAT.has(info.format) || info.width < settings.minWidth) return null
  const format = info.format as keyof FormatEnum

  const tiled = settings.position === 'tiled'
  const logoSize = await sharp(LOGO.light).metadata()
  const longest = Math.max(24, Math.round((Math.min(info.width, info.height) * settings.sizePercent) / 100))
  const ratio = (logoSize.width ?? 1) / (logoSize.height ?? 1)
  const size = ratio >= 1 ? { width: longest, height: Math.round(longest / ratio) } : { width: Math.round(longest * ratio), height: longest }
  const margin = Math.round((Math.min(info.width, info.height) * settings.marginPercent) / 100)
  if (size.width + margin * 2 > info.width || size.height + margin * 2 > info.height) return null
  const box = tiled ? null : placement(settings.position as Exclude<WatermarkPosition, 'tiled'>, info, size, margin)

  const tone = settings.tone === 'auto' ? ((await isBright(image, box)) ? 'dark' : 'light') : settings.tone
  const mark = await logo(tone, size.width, settings.opacityPercent / 100)

  const overlay: OverlayOptions = tiled
    ? {
        input: await sharp(mark.data)
          .extend({ top: mark.height, bottom: mark.height, left: Math.round(mark.width / 2), right: Math.round(mark.width / 2), background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .png()
          .toBuffer(),
        tile: true,
      }
    : { input: mark.data, left: box?.left ?? 0, top: box?.top ?? 0 }

  return sharp(image)
    .composite([overlay])
    .toFormat(format, format === 'png' ? {} : { quality: 95 })
    .toBuffer()
}
