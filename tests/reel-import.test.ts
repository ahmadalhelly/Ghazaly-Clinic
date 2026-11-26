import { describe, expect, it } from 'vitest'

import { titleFromCaption } from '@/features/reels/import-reels'
import { platformOf } from '@/lib/social/platforms'
import { isAllowedImageUrl } from '@/lib/social/remote-image'

describe('platformOf', () => {
  it.each([
    ['https://www.facebook.com/reel/123', 'facebook'],
    ['https://fb.watch/abc', 'facebook'],
    ['https://www.instagram.com/reel/xyz/', 'instagram'],
    ['https://vm.tiktok.com/abc', 'tiktok'],
    ['https://youtu.be/abc', 'youtube'],
  ])('%s is %s', (link, platform) => {
    expect(platformOf(link)).toBe(platform)
  })

  it.each(['http://www.facebook.com/reel/1', 'https://facebook.com.evil.net/reel/1', 'https://notfacebook.com/reel/1', 'javascript:alert(1)'])(
    'rejects %s',
    (link) => {
      expect(platformOf(link)).toBeNull()
    },
  )
})

describe('isAllowedImageUrl', () => {
  it('accepts platform CDNs over https', () => {
    expect(isAllowedImageUrl('https://scontent.xx.fbcdn.net/v/t15/cover.jpg')).toBe(true)
    expect(isAllowedImageUrl('https://i.ytimg.com/vi/abc/hqdefault.jpg')).toBe(true)
  })

  it.each([
    'http://scontent.fbcdn.net/cover.jpg',
    'https://fbcdn.net.attacker.io/cover.jpg',
    'https://169.254.169.254/latest/meta-data',
    'https://localhost/cover.jpg',
    'https://scontent.fbcdn.net:8443/cover.jpg',
  ])('rejects %s', (url) => {
    expect(isAllowedImageUrl(url)).toBe(false)
  })
})

describe('titleFromCaption', () => {
  it('uses the first line without hashtags', () => {
    expect(titleFromCaption('#تجميل\nنتيجة شفط الدهون بعد شهر #ghazaly\nتفاصيل', 'instagram')).toBe('نتيجة شفط الدهون بعد شهر')
  })

  it('falls back to the platform name', () => {
    expect(titleFromCaption('#reels #ghazaly', 'facebook')).toBe('ريل من Facebook')
  })

  it('shortens long captions', () => {
    expect(titleFromCaption('أ'.repeat(80), 'tiktok')).toHaveLength(60)
  })
})
