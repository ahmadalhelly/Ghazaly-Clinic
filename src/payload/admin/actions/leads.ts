'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { requirePermission } from '../session'

const input = z.object({
  draftId: z.coerce.number().int().positive(),
  status: z.enum(['open', 'contacted', 'booked', 'dismissed']),
})

export async function setDraftStatus(formData: FormData): Promise<void> {
  const { payload, user } = await requirePermission('patientData')
  const { draftId, status } = input.parse(Object.fromEntries(formData))
  await payload.update({
    collection: 'booking-drafts',
    id: draftId,
    data: { status, ...(status === 'contacted' && { contactedAt: new Date().toISOString() }) },
    overrideAccess: false,
    user,
  })
  revalidatePath('/admin/leads')
}
