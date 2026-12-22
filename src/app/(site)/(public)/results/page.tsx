import type { Metadata } from 'next'

import { loadReels } from '@/features/reels/load-reels'
import { ReelStrip } from '@/features/reels/ReelStrip'
import { loadAllCases } from '@/features/results/load-cases'
import { ResultsPage } from '@/features/results/ResultsPage'
import { pageMetadata } from '@/lib/seo'

import { loadChrome } from '../load-chrome'

export async function generateMetadata(): Promise<Metadata> {
  const { cases } = await loadAllCases()
  return pageMetadata({
    path: '/results',
    title: 'النتائج قبل وبعد',
    description: 'صور قبل وبعد لحالات د. محمد الغزالي في تجميل الوجه والجسم، منشورة بموافقة أصحابها.',
    noIndex: cases.length === 0,
  })
}

export default async function ResultsRoute() {
  const [{ settings, home }, results, reels] = await Promise.all([loadChrome(), loadAllCases(), loadReels()])
  const videos = reels.filter((reel) => reel.placements.includes('results') && reel.video !== null)
  return (
    <ResultsPage
      title={home.headings?.results?.title || 'النتائج قبل وبعد.'}
      results={results}
      gateText={home.resultsGateText ?? ''}
      showSound={home.dial?.sound !== false}
      whatsapp={settings.whatsapp}
      videos={videos.length > 0 ? <ReelStrip title="فيديوهات النتائج" reels={videos} /> : undefined}
    />
  )
}
