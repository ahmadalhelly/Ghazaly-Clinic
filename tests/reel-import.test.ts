import { describe, expect, it } from 'vitest'

import { titleFromCaption } from '@/features/reels/import-reels'
import { matchesReelFilter, type ReelFilter } from '@/features/reels/reel-filter'
import { shortReelTitle } from '@/domain/reel'
import { toCairoDate } from '@/lib/dates'
import type { SocialReel } from '@/lib/social/meta'
import { platformOf } from '@/lib/social/platforms'
import { isAllowedMediaUrl } from '@/lib/social/remote-file'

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

describe('isAllowedMediaUrl', () => {
  it('accepts platform CDNs over https', () => {
    expect(isAllowedMediaUrl('https://scontent.xx.fbcdn.net/v/t15/cover.jpg')).toBe(true)
    expect(isAllowedMediaUrl('https://i.ytimg.com/vi/abc/hqdefault.jpg')).toBe(true)
  })

  it.each([
    'http://scontent.fbcdn.net/cover.jpg',
    'https://fbcdn.net.attacker.io/cover.jpg',
    'https://169.254.169.254/latest/meta-data',
    'https://localhost/cover.jpg',
    'https://scontent.fbcdn.net:8443/cover.jpg',
  ])('rejects %s', (url) => {
    expect(isAllowedMediaUrl(url)).toBe(false)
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

describe('matchesReelFilter', () => {
  const filterReels = (items: SocialReel[], filter: ReelFilter) =>
    items.filter((item) => matchesReelFilter({ platform: item.platform, day: toCairoDate(new Date(item.publishedAt)), text: item.caption }, filter))
  const reel = (key: string, platform: SocialReel['platform'], publishedAt: string, caption: string): SocialReel => ({
    key,
    platform,
    caption,
    permalink: `https://example.com/${key}`,
    thumbnail: null,
    publishedAt,
    views: null,
  })
  const reels = [
    reel('a', 'facebook', '2026-11-20T10:00:00Z', 'نحت البطن'),
    reel('b', 'instagram', '2026-10-31T22:30:00Z', 'شد الوجه'),
    reel('c', 'instagram', '2026-09-01T10:00:00Z', 'نحت الجسم'),
  ]

  it('filters by platform, Cairo day range and caption', () => {
    expect(filterReels(reels, { platform: 'instagram' }).map((item) => item.key)).toEqual(['b', 'c'])
    expect(filterReels(reels, { from: '2026-11-01' }).map((item) => item.key)).toEqual(['a', 'b'])
    expect(filterReels(reels, { query: 'نحت', to: '2026-10-31' }).map((item) => item.key)).toEqual(['c'])
  })
})

describe('shortReelTitle', () => {
  it('keeps short titles and cuts long ones at a word', () => {
    expect(shortReelTitle('شفط الدهون بالفيزر')).toBe('شفط الدهون بالفيزر')
    expect(shortReelTitle('٩ لتر من الدهون.. وأول جملة قالتها حالتنا')).toBe('٩ لتر من الدهون')
    const cut = shortReelTitle('وراء كل نتيجة حكاية وحكاية النهارده مع حالة الليبيديما')
    expect(cut.endsWith('…')).toBe(true)
    expect(cut.length).toBeLessThanOrEqual(24)
  })
})
