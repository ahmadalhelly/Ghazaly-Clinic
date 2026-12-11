import type { Metadata } from 'next'

import { guideTopics } from '@/features/not-found/guide-topics'
import { NotFoundPanel } from '@/features/not-found/NotFoundPanel'

import { loadChrome } from './load-chrome'

export const metadata: Metadata = { title: 'الصفحة مش موجودة', robots: { index: false } }

export default async function PublicNotFound() {
  const { specialties, branches, noor } = await loadChrome()
  return <NotFoundPanel topics={guideTopics({ specialties, branches, withNoor: noor.enabledOnSite !== false })} />
}
