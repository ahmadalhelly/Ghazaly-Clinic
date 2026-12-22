export type Point = { x: number; y: number }
export type Size = { width: number; height: number }
/** Offset is measured from the centre of the stage, in pixels. */
export type View = { scale: number; x: number; y: number }

export const RESTING_VIEW: View = { scale: 1, x: 0, y: 0 }
export const DOUBLE_TAP_SCALE = 2.5

const MAX_SCALE = 5
const SWIPE_DISTANCE_RATIO = 0.22
const FLICK_SPEED = 0.45

const between = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value))

export function fittedSize(stage: Size, photo: Size): Size {
  const ratio = Math.min(stage.width / photo.width, stage.height / photo.height)
  return { width: photo.width * ratio, height: photo.height * ratio }
}

// The photo can be dragged only as far as its own edge, and never when it already fits.
export function keepInside(view: View, stage: Size, photo: Size): View {
  const scale = Math.max(1, Math.min(MAX_SCALE, view.scale))
  if (scale === 1) return RESTING_VIEW
  const fitted = fittedSize(stage, photo)
  return {
    scale,
    x: between(view.x, Math.max(0, (fitted.width * scale - stage.width) / 2)),
    y: between(view.y, Math.max(0, (fitted.height * scale - stage.height) / 2)),
  }
}

// The spot under the fingers stays under them while the scale changes.
export function zoomAt(view: View, scale: number, focus: Point): View {
  const next = Math.max(1, Math.min(MAX_SCALE, scale))
  const ratio = next / view.scale
  return { scale: next, x: focus.x - (focus.x - view.x) * ratio, y: focus.y - (focus.y - view.y) * ratio }
}

// The page reads right to left, so pulling a photo to the right brings the next one in from the left.
export function photoAfterSwipe(index: number, count: number, distance: number, elapsedMs: number, width: number): number {
  const isFlick = Math.abs(distance) / Math.max(1, elapsedMs) > FLICK_SPEED
  if (!isFlick && Math.abs(distance) < width * SWIPE_DISTANCE_RATIO) return index
  return Math.max(0, Math.min(count - 1, index + Math.sign(distance)))
}
