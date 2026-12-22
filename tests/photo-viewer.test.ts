import { describe, expect, it } from 'vitest'

import { keepInside, photoAfterSwipe, RESTING_VIEW, zoomAt } from '@/components/ui/PhotoViewer/zoom'

const stage = { width: 400, height: 800 }
const portrait = { width: 800, height: 1000 }

describe('photo zoom', () => {
  it('keeps the touched spot in place while zooming', () => {
    const view = zoomAt(RESTING_VIEW, 2, { x: 100, y: -50 })
    expect((100 - view.x) / view.scale).toBe(100)
    expect((-50 - view.y) / view.scale).toBe(-50)
  })

  it('stops a dragged photo at its own edge', () => {
    expect(keepInside({ scale: 2, x: 999, y: 999 }, stage, portrait)).toEqual({ scale: 2, x: 200, y: 100 })
  })

  it('returns to rest when pinched smaller than the screen', () => {
    expect(keepInside({ scale: 0.6, x: 40, y: 10 }, stage, portrait)).toEqual(RESTING_VIEW)
  })
})

describe('photo swipe', () => {
  it('moves right to left, like the page', () => {
    expect(photoAfterSwipe(1, 4, 150, 400, 400)).toBe(2)
    expect(photoAfterSwipe(1, 4, -150, 400, 400)).toBe(0)
  })

  it('accepts a short flick and ignores a small nudge', () => {
    expect(photoAfterSwipe(0, 4, 50, 80, 400)).toBe(1)
    expect(photoAfterSwipe(0, 4, 50, 600, 400)).toBe(0)
  })

  it('stays within the first and last photo', () => {
    expect(photoAfterSwipe(3, 4, 300, 300, 400)).toBe(3)
    expect(photoAfterSwipe(0, 4, -300, 300, 400)).toBe(0)
  })
})
