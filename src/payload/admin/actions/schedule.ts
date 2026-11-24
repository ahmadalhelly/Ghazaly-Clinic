'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { createClosure, setClosureActive, updateSchedule } from '@/lib/notion/mutations'

import { requirePermission } from '../session'

const WEEKDAYS = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'] as const
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

const scheduleInput = z.object({
  pageId: z.string().uuid(),
  days: z.array(z.enum(WEEKDAYS)),
  hours: z.string().trim().min(3).max(80),
})

const closureInput = z
  .object({
    reason: z.string().trim().min(2).max(120),
    from: isoDate,
    to: isoDate.or(z.literal('')),
    branch: z.enum(['all', 'tanta', 'tagamoa', 'online']),
  })
  .transform((closure) => ({ ...closure, to: closure.to || closure.from }))
  .refine((closure) => closure.to >= closure.from, 'تاريخ النهاية قبل البداية')

const toggleInput = z.object({ pageId: z.string().uuid(), isActive: z.enum(['true', 'false']) })

export async function saveSchedule(formData: FormData): Promise<void> {
  await requirePermission('schedule')
  const { pageId, days, hours } = scheduleInput.parse({
    pageId: formData.get('pageId'),
    days: formData.getAll('days'),
    hours: formData.get('hours'),
  })
  await updateSchedule(pageId, { days, hours })
  revalidatePath('/admin/schedule')
}

export async function addClosure(formData: FormData): Promise<void> {
  await requirePermission('schedule')
  const closure = closureInput.parse(Object.fromEntries(formData))
  await createClosure({ ...closure, isActive: true })
  revalidatePath('/admin/schedule')
}

export async function toggleClosure(formData: FormData): Promise<void> {
  await requirePermission('schedule')
  const { pageId, isActive } = toggleInput.parse(Object.fromEntries(formData))
  await setClosureActive(pageId, isActive === 'true')
  revalidatePath('/admin/schedule')
}
