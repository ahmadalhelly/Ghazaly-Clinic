import type { CollectionAfterChangeHook } from 'payload'

import { sendSiteEvent } from '@/features/booking/n8n-client'
import { getEnv } from '@/lib/env'

type ConsentDoc = { id: number | string; consent?: { status?: string | null; patientPhone?: string | null; token?: string | null } | null }

// Re-sending on every save would spam the patient; only a new or changed phone triggers the link.
export const requestPatientConsent: CollectionAfterChangeHook<ConsentDoc> = async ({ doc, previousDoc, req }) => {
  const consent = doc.consent
  if (consent?.status !== 'pending' || !consent.patientPhone || !consent.token) return doc
  if (previousDoc?.consent?.patientPhone === consent.patientPhone) return doc

  await sendSiteEvent(
    req.payload,
    {
      name: 'caseStudy.consentRequested',
      caseStudyId: String(doc.id),
      phone: consent.patientPhone,
      link: new URL(`/consent/${consent.token}`, getEnv().SITE_URL).toString(),
    },
    `consent-${doc.id}-${consent.patientPhone}`,
  )
  return doc
}
