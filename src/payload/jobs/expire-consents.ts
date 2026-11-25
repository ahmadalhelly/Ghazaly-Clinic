import type { TaskConfig } from 'payload'

import { sendSiteEvent } from '@/features/booking/n8n-client'
import { addDays, toCairoDate } from '@/lib/dates'

type Output = { expired: number; expiringSoon: number }

export const expireConsents: TaskConfig<{ input: object; output: Output }> = {
  slug: 'expireConsents',
  label: 'إنهاء موافقات الصور المنتهية',
  schedule: [{ cron: '0 3 * * *', queue: 'daily' }],
  outputSchema: [
    { name: 'expired', type: 'number', required: true },
    { name: 'expiringSoon', type: 'number', required: true },
  ],
  handler: async ({ req }) => {
    const { payload } = req
    const today = toCairoDate(new Date())
    const settings = await payload.findGlobal({ slug: 'booking-settings', req, overrideAccess: true })
    const warnUntil = addDays(today, settings.consent?.warnDaysBefore ?? 14)

    const expired = await payload.find({
      collection: 'case-studies',
      where: { 'consent.status': { equals: 'granted' }, 'consent.expiresAt': { less_than_equal: today } },
      limit: 200,
      depth: 0,
      overrideAccess: true,
      req,
    })
    for (const caseStudy of expired.docs) {
      await payload.update({
        collection: 'case-studies',
        id: caseStudy.id,
        data: { _status: 'draft', consent: { ...caseStudy.consent, status: 'expired' } },
        overrideAccess: true,
        req,
      })
    }

    const expiringSoon = await payload.count({
      collection: 'case-studies',
      where: {
        'consent.status': { equals: 'granted' },
        'consent.expiresAt': { greater_than: today, less_than_equal: warnUntil },
      },
      overrideAccess: true,
      req,
    })

    if (expired.totalDocs || expiringSoon.totalDocs) {
      await sendSiteEvent(
        payload,
        {
          name: 'team.alert',
          text: `صور قبل وبعد: ${expired.totalDocs} اتشالت من الموقع لأن الموافقة خلصت، و${expiringSoon.totalDocs} موافقتها هتخلص قبل ${warnUntil}.`,
        },
        `consents-${today}`,
      )
    }

    return { output: { expired: expired.totalDocs, expiringSoon: expiringSoon.totalDocs } }
  },
}
