import type { Metadata } from 'next'

import { LegalPage } from '@/components/layout/LegalPage/LegalPage'
import { getSiteSettings } from '@/payload/content'

export const metadata: Metadata = { title: 'سياسة الخصوصية' }

export default async function Page() {
  const settings = await getSiteSettings()
  return <LegalPage title="سياسة الخصوصية" content={settings.privacyPolicy} whatsapp={settings.whatsapp} />
}
