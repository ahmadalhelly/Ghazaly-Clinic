export const WATERMARK_POSITIONS = ['bottomLeft', 'bottomRight', 'topLeft', 'topRight', 'center', 'tiled'] as const
export type WatermarkPosition = (typeof WATERMARK_POSITIONS)[number]

export const WATERMARK_TONES = ['auto', 'light', 'dark'] as const
export type WatermarkTone = (typeof WATERMARK_TONES)[number]

export type WatermarkSettings = {
  enabled: boolean
  tone: WatermarkTone
  position: WatermarkPosition
  sizePercent: number
  opacityPercent: number
  marginPercent: number
  minWidth: number
}

export const WATERMARK_POSITION_LABEL: Record<WatermarkPosition, string> = {
  bottomLeft: 'تحت شمال',
  bottomRight: 'تحت يمين',
  topLeft: 'فوق شمال',
  topRight: 'فوق يمين',
  center: 'في النص',
  tiled: 'متكرر على الصورة',
}

export const WATERMARK_TONE_LABEL: Record<WatermarkTone, string> = {
  auto: 'تلقائي حسب الصورة',
  light: 'لوجو أبيض',
  dark: 'لوجو أسود',
}
