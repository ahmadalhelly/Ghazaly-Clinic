import type { Metadata } from 'next'

import { BranchesPage } from '@/features/branches/BranchesPage'
import { toVipOffer } from '@/features/branches/vip-offer'
import { pageMetadata } from '@/lib/seo'

import { loadChrome } from '../load-chrome'

export async function generateMetadata(): Promise<Metadata> {
  const { branches } = await loadChrome()
  return pageMetadata({
    path: '/branches',
    title: 'الفروع والمواعيد',
    description: `عناوين ومواعيد كشف د. محمد الغزالي: ${branches.map((branch) => branch.name).join('، ')}.`,
  })
}

export default async function BranchesRoute() {
  const { branches, home, settings } = await loadChrome()
  return <BranchesPage title={home.headings?.branches?.title || 'الفروع والمواعيد.'} branches={branches} vip={toVipOffer(home, settings.whatsapp)} />
}
