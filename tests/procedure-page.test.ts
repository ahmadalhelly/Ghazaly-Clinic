import { describe, expect, it } from 'vitest'

import { isListed, toProcedureDetails } from '@/features/procedures/procedure-details'
import { hasText } from '@/lib/rich-text'
import type { Media, Procedure } from '@/payload-types'

const paragraph = (text: string) => ({ type: 'paragraph', version: 1, children: text ? [{ type: 'text', version: 1, text }] : [] })
const bodyOf = (text: string): Procedure['body'] => ({
  root: { type: 'root', version: 1, direction: 'rtl', format: '', indent: 0, children: [paragraph(text)] },
})

const procedure: Procedure = {
  id: 7,
  title: 'شد البطن',
  slug: 'tummy-tuck',
  category: 3,
  updatedAt: '2026-12-22T00:00:00.000Z',
  createdAt: '2026-12-22T00:00:00.000Z',
}

describe('procedure page', () => {
  it('leaves out everything the clinic has not written yet', () => {
    const details = toProcedureDetails({ ...procedure, body: bodyOf(''), duration: ' ' })
    expect(details).toMatchObject({ specialtyId: 3, summary: '', photos: [], facts: [], body: null, questions: [] })
  })

  it('keeps the facts that are filled in', () => {
    const details = toProcedureDetails({ ...procedure, body: bodyOf('الشرح'), recovery: 'أسبوعين' })
    expect(details.facts).toEqual([{ label: 'فترة النقاهة', value: 'أسبوعين' }])
    expect(details.body).not.toBeNull()
  })

  it('stays out of Google until the explanation is written, or when the clinic hides it', () => {
    expect(isListed({ body: bodyOf('') })).toBe(false)
    expect(isListed({ body: bodyOf('الشرح') })).toBe(true)
    expect(isListed({ body: bodyOf('الشرح'), seo: { noIndex: true } })).toBe(false)
  })

  it('shows the main photo then the gallery, without repeats or before/after photos', () => {
    const media = (id: number, purpose: Media['purpose'] = 'site') =>
      ({ id, alt: 'صورة', purpose, url: `/api/media/file/${id}.webp`, width: 800, height: 1000, mimeType: 'image/webp' }) as Media
    const details = toProcedureDetails({ ...procedure, image: media(1), gallery: [media(1), media(2), media(3, 'caseStudy'), 4] })
    expect(details.photos.map((photo) => photo.src)).toEqual(['/api/media/file/1.webp', '/api/media/file/2.webp'])
  })

  it('counts nested text and pictures as content', () => {
    expect(
      hasText({ type: 'root', children: [{ type: 'list', children: [{ type: 'listitem', children: [{ type: 'text', text: 'نقطة' }] }] }] }),
    ).toBe(true)
    expect(hasText({ type: 'root', children: [{ type: 'upload' }] })).toBe(true)
    expect(hasText(null)).toBe(false)
  })
})
