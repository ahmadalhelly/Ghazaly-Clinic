import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { PAGE_SLUG } from '@/domain/custom-section'
import { CustomSectionView, PageTitle } from '@/features/custom-sections/CustomSectionView'
import { loadPage } from '@/features/custom-sections/load-sections'

import { loadChrome } from '../load-chrome'

type Props = { params: Promise<{ slug: string }> }

async function pageOf(slug: string) {
  if (slug.length > 60 || !PAGE_SLUG.test(slug)) return null
  const { settings } = await loadChrome()
  return loadPage(slug, settings.whatsapp)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await pageOf((await params).slug)
  return page ? { title: page.title, description: page.description || undefined } : {}
}

export default async function CustomPage({ params }: Props) {
  const page = await pageOf((await params).slug)
  if (!page) notFound()
  const { home } = await loadChrome()
  const sound = home.dial?.sound !== false
  return (
    <>
      <PageTitle title={page.title} text={page.description} />
      {page.sections.map((section) => (
        <CustomSectionView key={section.id} section={section} showSound={sound} />
      ))}
    </>
  )
}
