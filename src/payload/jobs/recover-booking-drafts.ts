import type { TaskConfig } from 'payload'

import { fillTemplate } from '@/features/booking/message-template'
import { sendSiteEvent } from '@/features/booking/n8n-client'

type Output = { contacted: number }

const BRANCH_NAMES = { tanta: 'طنطا', tagamoa: 'التجمع الخامس', online: 'أونلاين' } as const

export const recoverBookingDrafts: TaskConfig<{ input: object; output: Output }> = {
  slug: 'recoverBookingDrafts',
  label: 'متابعة الحجوزات اللي ماكملتش',
  schedule: [{ cron: '*/10 * * * *', queue: 'frequent' }],
  outputSchema: [{ name: 'contacted', type: 'number', required: true }],
  handler: async ({ req }) => {
    const { payload } = req
    const settings = await payload.findGlobal({ slug: 'booking-settings', req, overrideAccess: true })
    if (!settings.recovery?.enabled) return { output: { contacted: 0 } }

    const cutoff = new Date(Date.now() - (settings.recovery.delayMinutes ?? 60) * 60_000).toISOString()
    const notifications = await payload.findGlobal({ slug: 'notifications', req, overrideAccess: true })
    const drafts = await payload.find({
      collection: 'booking-drafts',
      where: { status: { equals: 'open' }, createdAt: { less_than: cutoff } },
      limit: 50,
      depth: 0,
      overrideAccess: true,
      req,
    })

    let contacted = 0
    for (const draft of drafts.docs) {
      const message = fillTemplate(notifications.whatsapp?.draftRecovery ?? '', {
        'الاسم': draft.patientName ?? '',
        'الفرع': draft.branch ? BRANCH_NAMES[draft.branch] : '',
      })
      const sent = await sendSiteEvent(
        payload,
        { name: 'bookingDraft.recover', draftId: String(draft.id), phone: draft.phone, patientName: draft.patientName ?? '', message },
        `draft-${draft.draftKey}`,
      )
      if (!sent) continue
      await payload.update({
        collection: 'booking-drafts',
        id: draft.id,
        data: { status: 'contacted', contactedAt: new Date().toISOString() },
        overrideAccess: true,
        req,
      })
      contacted++
    }
    return { output: { contacted } }
  },
}
