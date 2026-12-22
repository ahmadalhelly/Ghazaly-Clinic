import type { Metadata } from 'next'

import { BookingPage } from '@/features/booking/BookingPage'
import { pageMetadata } from '@/lib/seo'

import { loadChrome } from '../load-chrome'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export function generateMetadata(): Metadata {
  return pageMetadata({
    path: '/booking',
    title: 'احجز كشف',
    description: 'احجز كشف مع د. محمد الغزالي في طنطا أو التجمع الخامس أو أونلاين، والتأكيد بيوصلك على واتساب.',
  })
}

// Ads and messages can link to a ready form: /booking?branch=tanta&procedure=<the procedure's slug>.
// Only names the clinic already lists are filled in; anything else in the link is ignored.
export default async function BookingRoute({ searchParams }: Props) {
  const [params, { branches, specialties }] = await Promise.all([searchParams, loadChrome()])
  const branch = branches.find((entry) => entry.id === params.branch)
  const specialty = specialties.find((entry) => entry.procedures.some((procedure) => procedure.slug === params.procedure))
  const procedure = specialty?.procedures.find((entry) => entry.slug === params.procedure)
  return <BookingPage initialBranch={branch?.id} initialProcedure={specialty && procedure ? `${procedure.title} (${specialty.name})` : undefined} />
}
