'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { metaKept, metaLink, NOTION_KEPT } from '@/domain/ad-billing'
import { compareWithMeta, expenseFromEvent, loadMetaSetup } from '@/features/finance/meta-billing'
import { logger } from '@/lib/logger'
import { notionRefusal } from '@/lib/notion/client'
import { patchExpense, saveExpense, saveFunding, trashLedgerRow } from '@/lib/notion/mutations'
import { getLedgerChoices } from '@/lib/notion/queries'

import { parseExpenseForm, parseFundingForm } from '../data/ledger-input'
import { requireOwner } from '../session'

export type LedgerFormState = { ok: boolean; error?: string } | null

async function writeToNotion(what: string, run: () => Promise<LedgerFormState>): Promise<LedgerFormState> {
  try {
    const result = await run()
    if (result?.ok) revalidatePath('/admin/budget')
    return result
  } catch (error) {
    logger.error(`${what} failed`, { error: String(error) })
    const refusal = notionRefusal(error)
    return { ok: false, error: refusal ? `ما اتحفظش: ${refusal}` : 'تعذّر الحفظ في نوشن، حاول مرة تانية' }
  }
}

// Finance numbers change only from the owner's account; everyone else with the finance view reads them.
export async function saveExpenseRow(_previous: LedgerFormState, formData: FormData): Promise<LedgerFormState> {
  await requireOwner()
  return writeToNotion('expense save', async () => {
    const parsed = parseExpenseForm(formData, (await getLedgerChoices()).expense)
    if (!parsed.ok) return parsed
    await saveExpense(parsed.fields, parsed.pageId)
    return { ok: true }
  })
}

export async function saveFundingRow(_previous: LedgerFormState, formData: FormData): Promise<LedgerFormState> {
  await requireOwner()
  return writeToNotion('funding save', async () => {
    const parsed = parseFundingForm(formData, (await getLedgerChoices()).funding)
    if (!parsed.ok) return parsed
    await saveFunding(parsed.fields, parsed.pageId)
    return { ok: true }
  })
}

const removeInput = z.object({ sheet: z.enum(['expense', 'funding']), pageId: z.string().uuid() })

export async function removeLedgerRow(_previous: LedgerFormState, formData: FormData): Promise<LedgerFormState> {
  await requireOwner()
  const parsed = removeInput.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'الصف ده مش موجود' }
  return writeToNotion('ledger remove', async () => {
    await trashLedgerRow(parsed.data.sheet, parsed.data.pageId)
    return { ok: true }
  })
}

const resolveInput = z.object({
  key: z.string().min(3).max(200),
  choice: z.enum(['meta', 'notion', 'add', 'remove']),
  range: z
    .string()
    .regex(/^(recent|\d{4})$/)
    .optional(),
})

const withNote = (notes: string, note: string) => [notes, note].filter(Boolean).join(' · ')

// Only the difference's key comes from the page; what it refers to is worked out again here from Meta and Notion.
export async function resolveMetaMismatch(_previous: LedgerFormState, formData: FormData): Promise<LedgerFormState> {
  const { payload } = await requireOwner()
  const parsed = resolveInput.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'الاختيار ده مش مظبوط' }
  const { key, choice, range } = parsed.data
  return writeToNotion('meta mismatch', async () => {
    const setup = await loadMetaSetup(payload)
    if (!setup) return { ok: false, error: 'الحساب الإعلاني مش مربوط' }
    const mismatch = (await compareWithMeta(setup, range)).mismatches.find((item) => item.key === key)
    if (!mismatch) return { ok: true }
    if (mismatch.kind === 'metaOnly' && choice === 'add') await saveExpense(expenseFromEvent(mismatch.event, mismatch.notionAccount))
    else if (mismatch.kind === 'amount' && choice === 'meta') {
      const amount = mismatch.event.currency === 'EGP' ? { egp: mismatch.event.amount } : { usd: mismatch.event.amount }
      await patchExpense(mismatch.row.notionPageId, { ...amount, notes: withNote(mismatch.row.notes, metaLink(mismatch.event.id)) })
    } else if (mismatch.kind === 'amount' && choice === 'notion')
      await patchExpense(mismatch.row.notionPageId, { notes: withNote(mismatch.row.notes, metaKept(mismatch.event.id)) })
    else if (mismatch.kind === 'notionOnly' && choice === 'notion')
      await patchExpense(mismatch.row.notionPageId, { notes: withNote(mismatch.row.notes, NOTION_KEPT) })
    else if (mismatch.kind === 'notionOnly' && choice === 'remove') await trashLedgerRow('expense', mismatch.row.notionPageId)
    else return { ok: false, error: 'الاختيار ده مش مناسب للفرق ده' }
    return { ok: true }
  })
}
