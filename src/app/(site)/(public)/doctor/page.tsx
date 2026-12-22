import type { Metadata } from 'next'

import { ArticleRail } from '@/features/articles/ArticleRail'
import { loadArticles } from '@/features/articles/load-articles'
import { BranchesSection } from '@/features/branches/BranchesSection'
import { hasProfile, toDoctorProfile } from '@/features/doctor/doctor-profile'
import { DoctorPage } from '@/features/doctor/DoctorPage'
import { loadReels } from '@/features/reels/load-reels'
import { ReelStrip } from '@/features/reels/ReelStrip'
import { pageMetadata } from '@/lib/seo'

import { loadChrome } from '../load-chrome'

const ARTICLES_LIMIT = 6

export async function generateMetadata(): Promise<Metadata> {
  const { home, settings } = await loadChrome()
  const profile = toDoctorProfile(home)
  return pageMetadata({
    path: '/doctor',
    title: [profile.name, settings.doctorTitle].filter(Boolean).join('، '),
    description: profile.text,
    image: profile.photos[0],
    noIndex: !hasProfile(home),
  })
}

export default async function DoctorRoute() {
  const [{ home, settings, branches }, reels, articles] = await Promise.all([loadChrome(), loadReels(), loadArticles()])
  const videos = reels.filter((reel) => reel.placements.includes('doctor'))
  return (
    <>
      <DoctorPage
        profile={toDoctorProfile(home)}
        role={settings.doctorTitle ?? ''}
        whatsapp={settings.whatsapp}
        videos={videos.length > 0 ? <ReelStrip title="فيديوهات مع الدكتور" reels={videos} /> : undefined}
      />
      <ArticleRail title="من المقالات" articles={articles.slice(0, ARTICLES_LIMIT)} />
      <BranchesSection heading={{ eyebrow: 'الكشف', title: 'احجز كشفك في أقرب فرع.' }} branches={branches} vip={null} />
    </>
  )
}
