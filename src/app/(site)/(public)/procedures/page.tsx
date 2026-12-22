import type { Metadata } from 'next'

import { ProcedureIndex } from '@/features/procedures/ProcedureIndex'
import { pageMetadata } from '@/lib/seo'

import { loadChrome } from '../load-chrome'

export async function generateMetadata(): Promise<Metadata> {
  const { specialties } = await loadChrome()
  return pageMetadata({
    path: '/procedures',
    title: 'كل العمليات',
    description: `عمليات التجميل مع د. محمد الغزالي: ${specialties.map((specialty) => specialty.name).join('، ')}.`,
  })
}

export default async function ProceduresPage() {
  const { specialties } = await loadChrome()
  return <ProcedureIndex title="كل العمليات، في مكان واحد." specialties={specialties} />
}
