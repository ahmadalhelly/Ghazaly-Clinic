'use server'

import { revalidatePath } from 'next/cache'
import type { Payload } from 'payload'
import { z } from 'zod'

import { sendSiteEvent } from '@/features/booking/n8n-client'
import type { CallCenterSplit } from '@/features/payroll/commission'
import { achievementText, monthName } from '@/features/payroll/wording'
import { logger } from '@/lib/logger'
import { trashBooking } from '@/lib/notion/mutations'

import { findMonth } from '../data/notion'
import { loadExtras, loadPayrollMonths, loadPayrollSetup } from '../data/payroll'
import { CASE_CHOICES } from '../data/payroll-cases'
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

const splitInput = z.object({ month: MONTH, split: z.enum(['higher', 'lower', 'own', 'each']) })

async function storeMonthSplit(payload: Payload, month: string, split: CallCenterSplit | null) {
  const existing = await payload.find({ collection: 'payroll-months', where: { month: { equals: month } }, limit: 1, depth: 0, overrideAccess: true })
  const doc = existing.docs[0]
  if (split === null) {
    if (doc) await payload.delete({ collection: 'payroll-months', id: doc.id, overrideAccess: true })
  } else if (doc) {
    await payload.update({ collection: 'payroll-months', id: doc.id, data: { callCenterSplit: split }, overrideAccess: true })
  } else {
    await payload.create({ collection: 'payroll-months', data: { month, callCenterSplit: split }, overrideAccess: true })
  }
}

// Picks how one month splits its shared cases. Picking the general setting's choice lets the month follow it again,
// unless the month was already announced: then it keeps what it was announced with.
export async function saveMonthSplit(raw: unknown): Promise<PayrollResult> {
  const parsed = splitInput.safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'الاختيار مش مظبوط' }
  const { payload } = await requirePermission('payroll')
  const { month, split } = parsed.data
  const [setup, extras] = await Promise.all([loadPayrollSetup(payload), loadExtras(payload, [month])])
  const announced = extras.get(month)?.announced ?? false
  await storeMonthSplit(payload, month, split === setup.rules.split && !announced ? null : split)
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
  // Once announced, the month keeps the split it was announced with, even if the general setting changes later.
  if (!result.splitOwn) await storeMonthSplit(payload, month, result.split)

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

const duplicateInput = z.object({ month: MONTH, key: z.string().min(1).max(400) })

async function findDuplicate(payload: Parameters<typeof loadPayrollMonths>[0]['payload'], month: string, key: string) {
  const setup = await loadPayrollSetup(payload)
  const [result] = (await loadPayrollMonths({ payload }, setup, [month])) ?? []
  return { setup, duplicate: result?.duplicates.find((row) => row.key === key) ?? null }
}

export async function decideDuplicate(raw: unknown): Promise<PayrollResult> {
  const parsed = duplicateInput.extend({ choice: z.enum(CASE_CHOICES), member: z.number().int().positive().nullable() }).safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'الاختيار مش مظبوط' }
  const { payload, user } = await requirePermission('payroll')
  const { month, key, choice } = parsed.data
  const member = choice === 'member' ? parsed.data.member : null
  const { setup, duplicate } = await findDuplicate(payload, month, key)
  if (!duplicate) return { ok: false, error: 'الحالة دي اتغيرت في الشيت، حدّث الصفحة' }
  if (choice === 'member' && !setup.members.some((row) => row.id === member)) return { ok: false, error: 'اختار مودريتور من فريق الكوميشن' }

  const existing = await payload.find({
    collection: 'case-decisions',
    where: { key: { equals: key } },
    limit: 1,
    depth: 0,
    user,
    overrideAccess: false,
  })
  const doc = existing.docs[0]
  if (doc) await payload.update({ collection: 'case-decisions', id: doc.id, data: { choice, member }, user, overrideAccess: false })
  else await payload.create({ collection: 'case-decisions', data: { month, key, choice, member }, user, overrideAccess: false })
  revalidatePath('/admin/payroll')
  return { ok: true }
}

// Moves one copy to Notion's trash; only a copy of a patient the panel itself found twice in that month's sheet.
export async function removeDuplicateCopy(raw: unknown): Promise<PayrollResult> {
  const parsed = duplicateInput.extend({ copy: z.string().min(1).max(64) }).safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'النسخة مش مظبوطة' }
  const { payload } = await requirePermission('payroll')
  const { month, key, copy } = parsed.data
  const { duplicate } = await findDuplicate(payload, month, key)
  if (!duplicate?.copies.some((row) => row.id === copy)) return { ok: false, error: 'الحالة دي اتغيرت في الشيت، حدّث الصفحة' }
  const sheet = await findMonth(payload, month)
  if (sheet?.key !== month) return { ok: false, error: 'تعذّر الوصول لشيت الشهر' }
  try {
    await trashBooking(sheet.dataSourceId, copy)
  } catch {
    return { ok: false, error: 'نوشن رفض المسح، جرّب تاني' }
  }
  logger.info('duplicate booking copy moved to Notion trash', { month })
  revalidatePath('/admin/payroll')
  return { ok: true, message: 'النسخة اتنقلت لسلة نوشن' }
}
