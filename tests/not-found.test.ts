import { describe, expect, it } from 'vitest'

import type { Branch } from '@/domain/branch'
import type { Specialty } from '@/domain/procedure'
import { guideTopics } from '@/features/not-found/guide-topics'

const specialty = (id: number, summary = ''): Specialty => ({ id, name: `تخصص ${id}`, term: '', summary, photo: { src: '/p.webp', alt: '', width: 1, height: 1 }, procedures: [] })
const branch = (name: string, daysLabel: string) => ({ name, daysLabel }) as Branch

describe('404 guide topics', () => {
  it('offers at most three specialties, then branches and results', () => {
    const topics = guideTopics({ specialties: [1, 2, 3, 4].map((id) => specialty(id)), branches: [], withNoor: false })
    expect(topics.map((topic) => topic.id)).toEqual(['specialty-1', 'specialty-2', 'specialty-3', 'branches', 'results'])
    expect(topics[0]?.action).toEqual({ kind: 'book', label: 'احجز استشارة عنها', procedure: 'تخصص 1' })
  })

  it('shortens long summaries at a word boundary', () => {
    const [topic] = guideTopics({ specialties: [specialty(1, 'كلمة '.repeat(80))], branches: [], withNoor: false })
    expect(topic?.reply.length).toBeLessThanOrEqual(151)
    expect(topic?.reply.endsWith('كلمة…')).toBe(true)
  })

  it('lists branch days and adds Noor only when she is on', () => {
    const topics = guideTopics({ specialties: [], branches: [branch('طنطا', 'الأحد والأربعاء'), branch('أونلاين', '')], withNoor: true })
    expect(topics.find((topic) => topic.id === 'branches')?.reply).toContain('طنطا: الأحد والأربعاء')
    expect(topics.find((topic) => topic.id === 'branches')?.reply).not.toContain('أونلاين')
    expect(topics.at(-1)?.action.kind).toBe('noor')
  })
})
