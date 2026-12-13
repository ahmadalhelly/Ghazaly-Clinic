'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { logger } from '@/lib/logger'
import { notionRefusal } from '@/lib/notion/client'
import { saveExpense, saveFunding, trashLedgerRow } from '@/lib/notion/mutations'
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
