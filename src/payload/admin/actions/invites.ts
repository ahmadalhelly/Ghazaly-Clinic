'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { APIError } from 'payload'
import { z } from 'zod'

import { requirePermission } from '../session'

const DAY = 24 * 60 * 60 * 1000

const optionalNumber = (max: number) =>
  z.preprocess((value) => (value === '' || value === null ? undefined : value), z.coerce.number().int().min(1).max(max).optional())

const newInvite = z
  .object({
    label: z.string().trim().min(2).max(80),
    role: z.coerce.number().int().positive(),
    maxUses: optionalNumber(100),
    days: optionalNumber(90),
  })
  .strict()

export async function createInvite(formData: FormData): Promise<void> {
  const { payload, user } = await requirePermission('team')
  const admin = payload.config.routes.admin
  const form = newInvite.safeParse({
    label: formData.get('label'),
    role: formData.get('role'),
    maxUses: formData.get('maxUses'),
    days: formData.get('days'),
  })
  if (!form.success) redirect(`${admin}/team?invite=invalid#invites`)

  const { label, role, maxUses, days } = form.data
  try {
    await payload.create({
      collection: 'invites',
      data: { label, role, maxUses, expiresAt: days ? new Date(Date.now() + days * DAY).toISOString() : undefined, active: true },
      overrideAccess: false,
      user,
    })
  } catch (error) {
    if (error instanceof APIError && error.status === 403) redirect(`${admin}/team?invite=role#invites`)
    throw error
  }
  redirect(`${admin}/team?invite=created#invites`)
}

const inviteId = z.object({ id: z.coerce.number().int().positive() })

export async function stopInvite(formData: FormData): Promise<void> {
  const { payload, user } = await requirePermission('team')
  const { id } = inviteId.parse({ id: formData.get('id') })
  await payload.update({ collection: 'invites', id, data: { active: false }, overrideAccess: false, user })
  revalidatePath(`${payload.config.routes.admin}/team`)
}
