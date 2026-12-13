export type ExpenseCategory =
  | 'facebookAds'
  | 'instagramAds'
  | 'tiktokAds'
  | 'moderation'
  | 'videoEditing'
  | 'commission'
  | 'bonus'
  | 'automation'
  | 'operations'
  | 'other'

export type Money = { egp: number; usd: number }

export type Expense = {
  notionPageId: string
  month: string
  category: ExpenseCategory
  amount: Money
  isPaid: boolean
}

export type Funding = {
  notionPageId: string
  month: string
  amount: Money
  isCarriedOver: boolean
}

export const AD_CATEGORIES = ['facebookAds', 'instagramAds', 'tiktokAds'] as const satisfies readonly ExpenseCategory[]

export const LEDGER_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

export type LedgerMonth = (typeof LEDGER_MONTHS)[number]

// One row of the expenses sheet with every column, so the owner edits the same fields Notion shows.
export type ExpenseFields = {
  monthName: LedgerMonth
  date: string
  platform: string
  status: string
  method: string
  egp: number | null
  usd: number | null
  currency: string
  accounts: string[]
  notes: string
}

export type FundingFields = {
  monthName: LedgerMonth
  date: string
  balance: string
  method: string
  egp: number | null
  usd: number | null
  currency: string
  notes: string
}

export type ExpenseEntry = Expense & ExpenseFields

export type FundingEntry = Funding & FundingFields

// The option lists are read from the sheets, so an option added in Notion shows in the panel at once.
export type LedgerChoices = {
  expense: { platforms: string[]; statuses: string[]; methods: string[]; currencies: string[]; accounts: string[] }
  funding: { balances: string[]; methods: string[]; currencies: string[] }
}

// A row with nothing but its date (Notion leaves these behind when a line is started and left) isn't shown.
export function isBlankLedgerRow(row: Partial<ExpenseFields & FundingFields>): boolean {
  return !row.platform && !row.balance && !(row.accounts?.length ?? 0) && !row.method && !row.egp && !row.usd && !row.status && !row.notes?.trim()
}

export type MonthNet = { month: string; income: Money; spent: Money; net: Money }

// Notion's yearly summary: the month's income less its expenses, every row counted whether paid or not.
export function monthlyNet(
  expenses: Pick<Expense, 'month' | 'amount'>[],
  funding: Pick<Funding, 'month' | 'amount'>[],
  months: string[],
): MonthNet[] {
  const sum = (rows: { month: string; amount: Money }[], month: string): Money =>
    rows
      .filter((row) => row.month === month)
      .reduce((total, row) => ({ egp: total.egp + row.amount.egp, usd: total.usd + row.amount.usd }), { egp: 0, usd: 0 })
  return months.flatMap((month) => {
    const income = sum(funding, month)
    const spent = sum(expenses, month)
    if (!income.egp && !income.usd && !spent.egp && !spent.usd) return []
    return [{ month, income, spent, net: { egp: income.egp - spent.egp, usd: income.usd - spent.usd } }]
  })
}
