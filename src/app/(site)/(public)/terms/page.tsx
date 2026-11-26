import type { Metadata } from 'next'

import { LegalPage } from '@/components/layout/LegalPage/LegalPage'
import { getSiteSettings } from '@/payload/content'

export const metadata: Metadata = { title: 'الشروط والأحكام' }

export default async function Page() {
  const settings = await getSiteSettings()
  return <LegalPage title="الشروط والأحكام" content={settings.terms} whatsapp={settings.whatsapp} />
}
