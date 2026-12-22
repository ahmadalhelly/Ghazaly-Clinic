import type { TaskConfig } from 'payload'

import { nearestOpenDay, recoveryWindow } from '@/features/booking/draft-recovery'
import { fillTemplate } from '@/features/booking/message-template'
import { sendSiteEvent } from '@/features/booking/n8n-client'

type Output = { contacted: number }

const BRANCH_NAMES = { tanta: 'طنطا', tagamoa: 'التجمع الخامس', online: 'أونلاين' } as const

export const recoverBookingDrafts: TaskConfig<{ input: object; output: Output }> = {
  slug: 'recoverBookingDrafts',
  label: 'متابعة الحجوزات اللي ماكملتش',
  schedule: [{ cron: '* * * * *', queue: 'frequent' }],
  outputSchema: [{ name: 'contacted', type: 'number', required: true }],
  handler: async ({ req }) => {
    const { payload } = req
    const settings = await payload.findGlobal({ slug: 'booking-settings', req, overrideAccess: true })
    if (!settings.recovery?.enabled) return { output: { contacted: 0 } }

    const { from, to } = recoveryWindow(Date.now(), settings.recovery.delayMinutes ?? 60)
    const notifications = await payload.findGlobal({ slug: 'notifications', req, overrideAccess: true })
    const drafts = await payload.find({
      collection: 'booking-drafts',
      // Counted from the last thing the visitor typed, so nobody is messaged halfway through the form.
      where: { status: { equals: 'open' }, createdAt: { greater_than: from }, updatedAt: { less_than: to } },
      limit: 50,
      depth: 0,
      overrideAccess: true,
      req,
    })

    if (drafts.docs.length === 0) return { output: { contacted: 0 } }

    // Loaded here because this file is part of the Payload config that load-branches imports.
    const { loadBranches } = await import('@/features/booking/load-branches')
    const { branches } = await loadBranches()

    let contacted = 0
    for (const draft of drafts.docs) {
      const day = nearestOpenDay(branches, draft.branch ?? null)
      if (!day) continue
      const message = fillTemplate(notifications.whatsapp?.draftRecovery ?? '', {
        الاسم: draft.patientName ?? '',
        الفرع: draft.branch ? BRANCH_NAMES[draft.branch] : '',
        اليوم: day,
      })
      const sent = await sendSiteEvent(
        payload,
        {
          name: 'bookingDraft.recover',
          draftId: String(draft.id),
          phone: draft.phone,
          patientName: draft.patientName ?? '',
          startedAt: draft.createdAt,
          message,
        },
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
