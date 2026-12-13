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
