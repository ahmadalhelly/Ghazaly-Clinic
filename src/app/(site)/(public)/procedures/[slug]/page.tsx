import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { ArticleRail } from '@/features/articles/ArticleRail'
import { loadArticles } from '@/features/articles/load-articles'
import { BranchesSection } from '@/features/branches/BranchesSection'
import { loadProcedure } from '@/features/procedures/load-procedure'
import { ProcedureHero } from '@/features/procedures/ProcedureHero'
import { ProcedureStory } from '@/features/procedures/ProcedureStory'
import { RelatedProcedures } from '@/features/procedures/RelatedProcedures'
import { loadReels } from '@/features/reels/load-reels'
import { ReelStrip } from '@/features/reels/ReelStrip'
import { loadProcedureCases } from '@/features/results/load-cases'
import { ResultsSection } from '@/features/results/ResultsSection'
import { pageMetadata } from '@/lib/seo'

import { loadChrome } from '../../load-chrome'

type Props = { params: Promise<{ slug: string }> }

async function pageOf(slug: string) {
  const [procedure, chrome] = await Promise.all([loadProcedure(slug), loadChrome()])
  const specialty = chrome.specialties.find((entry) => entry.id === procedure?.specialtyId)
  return procedure && specialty ? { procedure, specialty, chrome } : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await pageOf((await params).slug)
  if (!page) return {}
  const { procedure, specialty } = page
  return pageMetadata({
    path: `/procedures/${procedure.slug}`,
    title: `${procedure.title} · ${specialty.name}`,
    exactTitle: procedure.seo.title,
    description: procedure.seo.description || procedure.summary || specialty.summary,
    image: procedure.seo.image ?? procedure.photos[0] ?? specialty.photo,
    noIndex: !procedure.isListed,
  })
}

export default async function ProcedurePage({ params }: Props) {
  const page = await pageOf((await params).slug)
  if (!page) notFound()
  const { procedure, specialty, chrome } = page
  const [results, reels, articles] = await Promise.all([loadProcedureCases(procedure.id), loadReels(), loadArticles()])
  const videos = reels.filter((reel) => reel.procedureId === procedure.id && reel.video !== null)

  return (
    <>
      <ProcedureHero
        title={procedure.title}
        term={procedure.term}
        specialty={specialty.name}
        summary={procedure.summary || specialty.summary}
        photos={procedure.photos.length > 0 ? procedure.photos : [specialty.photo]}
        facts={procedure.facts}
        whatsapp={chrome.settings.whatsapp}
      />
      <ProcedureStory
        title={procedure.title}
        body={procedure.body}
        questions={procedure.questions}
        videos={videos.length > 0 ? <ReelStrip title="فيديوهات عن العملية" reels={videos} /> : undefined}
      />
      {results.cases.length > 0 && (
        <ResultsSection
          heading={{ eyebrow: 'النتائج', title: `${procedure.title}، قبل وبعد.` }}
          gateText={chrome.home.resultsGateText ?? ''}
          results={results}
          showSound={chrome.home.dial?.sound !== false}
          skipTo="#branches"
        />
      )}
      <ArticleRail title={`مقالات عن ${procedure.title}`} articles={articles.filter((entry) => entry.procedureId === procedure.id)} />
      <BranchesSection heading={{ eyebrow: 'الكشف', title: 'احجز كشفك في أقرب فرع.' }} branches={chrome.branches} vip={null} />
      <RelatedProcedures specialty={specialty.name} procedures={specialty.procedures.filter((entry) => entry.slug !== procedure.slug)} />
    </>
  )
}
