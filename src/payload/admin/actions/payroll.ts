'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { sendSiteEvent } from '@/features/booking/n8n-client'
import { achievementText, monthName } from '@/features/payroll/wording'
import { logger } from '@/lib/logger'

import { loadPayrollMonths, loadPayrollSetup } from '../data/payroll'
import { requirePermission } from '../session'

const MONTH = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)
const money = z.number().int().min(0).max(10_000_000)

const extrasInput = z.object({ month: MONTH, member: z.number().int().positive(), bonus: money, gift: money, eid: money })

export type PayrollResult = { ok: true; message?: string } | { ok: false; error: string }

export async function savePayslip(raw: unknown): Promise<PayrollResult> {
  const parsed = extrasInput.safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'الأرقام لازم تبقى صحيحة ومن غير كسور' }
  const { payload, user } = await requirePermission('payroll')
  const { month, member, ...extras } = parsed.data
  const setup = await loadPayrollSetup(payload)
  if (!setup.members.some((row) => row.id === member)) return { ok: false, error: 'الشخص ده مش في فريق الكوميشن' }

  const existing = await payload.find({
    collection: 'payslips',
    where: { month: { equals: month }, member: { equals: member } },
    limit: 1,
    depth: 0,
    user,
    overrideAccess: false,
  })
  const doc = existing.docs[0]
  if (doc) await payload.update({ collection: 'payslips', id: doc.id, data: extras, user, overrideAccess: false })
  else await payload.create({ collection: 'payslips', data: { month, member, ...extras }, user, overrideAccess: false })
  revalidatePath('/admin/payroll')
  return { ok: true }
}

// Each member hears only about their own month: a bell alert, and a WhatsApp message through n8n when a number is set.
export async function announceMonth(raw: unknown): Promise<PayrollResult> {
  const parsed = MONTH.safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'الشهر مش مظبوط' }
  const month = parsed.data
  const { payload } = await requirePermission('payroll')
  const setup = await loadPayrollSetup(payload)
  if (setup.members.length === 0) return { ok: false, error: 'ضيف فريق الكوميشن الأول من الإعدادات تحت' }

  const [result] = (await loadPayrollMonths({ payload }, setup, [month])) ?? []
  if (!result) return { ok: false, error: 'تعذّر قراية شيت الشهر من نوشن' }

  const now = new Date().toISOString()
  let messages = 0
  for (const [rank, statement] of result.statements.entries()) {
    const member = setup.members.find((row) => row.id === statement.member.id)
    const text = achievementText(statement, setup.lines, month, rank === 0 && statement.cases > 0)
    await payload.create({
      collection: 'alerts',
      data: {
        recipient: statement.member.id,
        event: 'monthAchievement',
        title: `إنجازك في ${monthName(month)}: ${statement.cases} حالة`,
        link: `/admin?achievement=${month}`,
      },
      overrideAccess: true,
      context: { skipAudit: true },
    })
    const existing = await payload.find({
      collection: 'payslips',
      where: { month: { equals: month }, member: { equals: statement.member.id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const doc = existing.docs[0]
    if (doc) await payload.update({ collection: 'payslips', id: doc.id, data: { announcedAt: now }, overrideAccess: true })
    else await payload.create({ collection: 'payslips', data: { month, member: statement.member.id, announcedAt: now }, overrideAccess: true })
    if (member?.whatsapp) {
      const sent = await sendSiteEvent(
        payload,
        { name: 'staff.achievement', phone: member.whatsapp, text },
        `achievement:${month}:${statement.member.id}`,
      )
      if (sent) messages += 1
      else logger.warn('achievement message not sent', { month })
    }
  }
  revalidatePath('/admin/payroll')
  return { ok: true, message: messages > 0 ? `اتبعت للفريق في اللوحة و${messages} رسالة واتساب` : 'اتبعت للفريق في اللوحة' }
}
