import { describe, expect, it } from 'vitest'

import { hasText, isListed, toProcedureDetails } from '@/features/procedures/procedure-details'
import type { Procedure } from '@/payload-types'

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
    expect(details).toMatchObject({ specialtyId: 3, summary: '', photo: null, facts: [], body: null, questions: [] })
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

  it('counts nested text and pictures as content', () => {
    expect(
      hasText({ type: 'root', children: [{ type: 'list', children: [{ type: 'listitem', children: [{ type: 'text', text: 'نقطة' }] }] }] }),
    ).toBe(true)
    expect(hasText({ type: 'root', children: [{ type: 'upload' }] })).toBe(true)
    expect(hasText(null)).toBe(false)
  })
})
