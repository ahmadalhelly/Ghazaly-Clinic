import { z } from 'zod'

import { LEDGER_MONTHS, type ExpenseFields, type FundingFields, type LedgerChoices } from '@/domain/finance'

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const amount = z
  .string()
  .trim()
  .transform((value) => (value === '' ? null : Number(value)))
  .refine((value) => value === null || (Number.isFinite(value) && value >= 0 && value <= 100_000_000), 'المبلغ مش مظبوط')
const option = z.string().trim().max(100)

const shared = {
  pageId: z.string().uuid().or(z.literal('')),
  monthName: z.enum(LEDGER_MONTHS),
  date: isoDate,
  method: option,
  egp: amount,
  usd: amount,
  currency: option,
}

const expenseInput = z.object({ ...shared, platform: option, status: option, accounts: z.array(option).max(10), notes: z.string().max(2000) })

const fundingInput = z.object({ ...shared, balance: option, notes: z.string().max(2000) })

export type LedgerParse<T> = { ok: true; pageId?: string; fields: T } | { ok: false; error: string }

// An empty choice is allowed, as in Notion; anything else has to be an option the sheet offers right now.
const offered = (value: string, options: string[]) => value === '' || options.includes(value)

// The currency follows the amount typed when it isn't picked, the way the sheet is filled by hand.
const currencyFor = (picked: string, usd: number | null, options: string[]) =>
  picked || (usd ? (options.find((name) => name === '$') ?? '') : (options.find((name) => name === 'EGP') ?? ''))

function fieldsOf(form: FormData) {
  return { ...Object.fromEntries([...form.entries()].filter(([, value]) => typeof value === 'string')), accounts: form.getAll('accounts') }
}

export function parseExpenseForm(form: FormData, choices: LedgerChoices['expense']): LedgerParse<ExpenseFields> {
  const parsed = expenseInput.safeParse(fieldsOf(form))
  if (!parsed.success) return { ok: false, error: 'راجع التاريخ والمبلغ' }
  const { pageId, ...input } = parsed.data
  if (!input.egp && !input.usd) return { ok: false, error: 'اكتب المبلغ بالجنيه أو بالدولار' }
  const choicesOk =
    offered(input.platform, choices.platforms) &&
    offered(input.status, choices.statuses) &&
    offered(input.method, choices.methods) &&
    offered(input.currency, choices.currencies) &&
    input.accounts.every((name) => choices.accounts.includes(name))
  if (!choicesOk) return { ok: false, error: 'أحد الاختيارات مش موجود في شيت المصروفات في نوشن' }
  return { ok: true, pageId: pageId || undefined, fields: { ...input, currency: currencyFor(input.currency, input.usd, choices.currencies) } }
}

export function parseFundingForm(form: FormData, choices: LedgerChoices['funding']): LedgerParse<FundingFields> {
  const parsed = fundingInput.safeParse(fieldsOf(form))
  if (!parsed.success) return { ok: false, error: 'راجع التاريخ والمبلغ' }
  const { pageId, ...input } = parsed.data
  if (!input.egp && !input.usd) return { ok: false, error: 'اكتب المبلغ بالجنيه أو بالدولار' }
  const choicesOk = offered(input.balance, choices.balances) && offered(input.method, choices.methods) && offered(input.currency, choices.currencies)
  if (!choicesOk) return { ok: false, error: 'أحد الاختيارات مش موجود في شيت الإيرادات في نوشن' }
  return { ok: true, pageId: pageId || undefined, fields: { ...input, currency: currencyFor(input.currency, input.usd, choices.currencies) } }
}
