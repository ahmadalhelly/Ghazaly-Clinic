import { describe, expect, it } from 'vitest'

import { hasProfile, toDoctorProfile } from '@/features/doctor/doctor-profile'
import type { Media } from '@/payload-types'

const photo = (id: number, purpose: Media['purpose']) =>
  ({ id, url: `/api/media/file/${id}.webp`, width: 800, height: 1000, mimeType: 'image/webp', alt: 'صورة', purpose }) as Media

describe('doctor page', () => {
  it('stays unlinked until the story or the career is written', () => {
    expect(hasProfile({ doctor: { text: 'نبذة' } })).toBe(false)
    expect(hasProfile({ doctor: { story: ' \n\n ' } })).toBe(false)
    expect(hasProfile({ doctor: { story: 'السيرة' } })).toBe(true)
    expect(hasProfile({ doctor: { career: [{ title: 'دكتوراه' }] } })).toBe(true)
  })

  it('splits the story on empty lines', () => {
    expect(toDoctorProfile({ doctor: { story: 'أول\nسطر\n \nتاني\n' } }).story).toEqual(['أول\nسطر', 'تاني'])
  })

  it('shows site photos only, without repeats', () => {
    const main = photo(1, 'site')
    const { photos } = toDoctorProfile({ doctor: { photo: main, gallery: [main, photo(2, 'caseStudy'), photo(3, 'site'), 9] } })
    expect(photos.map(({ src }) => src)).toEqual(['/api/media/file/1.webp', '/api/media/file/3.webp'])
  })

  it('falls back to the clinic picture', () => {
    expect(toDoctorProfile({}).photos).toHaveLength(1)
  })
})
