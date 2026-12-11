import type { BookingSource } from '@/domain/booking'
import type { Expense, ExpenseCategory, Funding, Money } from '@/domain/finance'

const ZERO: Money = { egp: 0, usd: 0 }

const add = (a: Money, b: Money): Money => ({
  egp: a.egp + b.egp,
  usd: a.usd + b.usd,
})

const total = (rows: { amount: Money }[]): Money => rows.reduce((sum, row) => add(sum, row.amount), ZERO)

export type CategorySpend = { category: ExpenseCategory; amount: Money }

export type BudgetSummary = {
  funded: Money
  spent: Money
  pending: Money
  remaining: Money
  categories: CategorySpend[]
}

export type ExpenseRow = Pick<Expense, 'month' | 'category' | 'amount' | 'isPaid'>
export type FundingRow = Pick<Funding, 'month' | 'amount'>

export function summarize(months: readonly string[], expenses: ExpenseRow[], funding: FundingRow[]): BudgetSummary {
  const inRange = new Set(months)
  const own = expenses.filter((expense) => inRange.has(expense.month))
  const funded = total(funding.filter((row) => inRange.has(row.month)))
  const spent = total(own)
  const byCategory = new Map<ExpenseCategory, Money>()
  for (const expense of own) byCategory.set(expense.category, add(byCategory.get(expense.category) ?? ZERO, expense.amount))
  return {
    funded,
    spent,
    pending: total(own.filter((expense) => !expense.isPaid)),
    remaining: { egp: funded.egp - spent.egp, usd: funded.usd - spent.usd },
    categories: [...byCategory]
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount.egp - a.amount.egp || b.amount.usd - a.amount.usd),
  }
}

export const adSpend = (summary: BudgetSummary, categories: readonly ExpenseCategory[]): Money =>
  total(summary.categories.filter((row) => categories.includes(row.category)))

export type AdChannel = {
  key: 'meta' | 'tiktok'
  categories: ExpenseCategory[]
  sources: BookingSource[]
}

// Meta runs Facebook and Instagram ads from one account, and their leads arrive on Messenger too.
export const AD_CHANNELS: AdChannel[] = [
  {
    key: 'meta',
    categories: ['facebookAds', 'instagramAds'],
    sources: ['facebook', 'instagram', 'messenger'],
  },
  { key: 'tiktok', categories: ['tiktokAds'], sources: ['tiktok'] },
]

export type ChannelCost = {
  key: AdChannel['key']
  spent: Money
  bookings: number | null
  costPerBooking: number | null
}

export function channelCosts(summary: BudgetSummary, sources: Partial<Record<BookingSource, number>> | null): ChannelCost[] {
  return AD_CHANNELS.map((channel) => {
    const spent = adSpend(summary, channel.categories)
    const count = sources ? channel.sources.reduce((sum, source) => sum + (sources[source] ?? 0), 0) : null
    return {
      key: channel.key,
      spent,
      bookings: count,
      costPerBooking: count ? Math.round(spent.egp / count) : null,
    }
  })
}
