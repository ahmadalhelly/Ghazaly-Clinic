import type { ExpenseEntry } from './finance'

// Prepaid accounts (funded by Fawry or InstaPay) show money added to the balance; card accounts show paid invoices.
export type BillingKind = 'funding' | 'charge'

export type AdBillingEvent = { id: string; accountId: string; kind: BillingKind; date: string; amount: number; currency: string }

export type LinkedAdAccount = { accountId: string; notionAccount: string }

export type LedgerRow = Pick<ExpenseEntry, 'notionPageId' | 'date' | 'platform' | 'egp' | 'usd' | 'accounts' | 'notes'>

export type BillingMismatch =
  | { key: string; kind: 'metaOnly'; event: AdBillingEvent; notionAccount: string }
  | { key: string; kind: 'amount'; event: AdBillingEvent; row: LedgerRow; notionAccount: string }
  | { key: string; kind: 'notionOnly'; row: LedgerRow; notionAccount: string }

export const AD_PLATFORMS = ['Facebook', 'Instagram']

// Decisions live in the row's own notes in Notion, so they survive here and stay visible there.
export const metaLink = (eventId: string) => `Meta #${eventId}`
export const metaKept = (eventId: string) => `Meta ✓ #${eventId}`
export const NOTION_KEPT = 'Meta ✓'

const SAME_PAYMENT_DAYS = 3
// Meta can show a payment a day or two after it was made, so a fresh row isn't called missing yet.
const META_LAG_DAYS = 2

const RECENT_DAYS = 60

const DAY = 86_400_000
const daysApart = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / DAY
const shiftDay = (day: string, days: number) => new Date(Date.parse(day) + days * DAY).toISOString().slice(0, 10)

export const amountIn = (row: Pick<LedgerRow, 'egp' | 'usd'>, currency: string) => (currency === 'EGP' ? row.egp : row.usd) ?? 0

// Which Meta payments are compared with Notion: by the account's type (top-ups for prepaid, invoices for card), or as chosen.
export const BILLING_SCOPES = ['auto', 'funding', 'charge', 'both'] as const
export type BillingScope = (typeof BILLING_SCOPES)[number]

export function scopeKinds(scope: BillingScope, prepaid: boolean | undefined): BillingKind[] {
  if (scope === 'funding') return ['funding']
  if (scope === 'charge') return ['charge']
  // An account whose type can't be read keeps both kinds, so nothing paid is missed.
  if (scope === 'both' || prepaid === undefined) return ['funding', 'charge']
  return prepaid ? ['funding'] : ['charge']
}

// A payment provider (Fawry, InstaPay) adds a few pounds on top, so a small gap in EGP can be read as its fee.
export type FeeRule = { ignore: boolean; limit: number }
export const DEFAULT_FEE_LIMIT = 20
const EXACT = 0.49

const tolerance = (currency: string, fees?: FeeRule) => (fees?.ignore && currency === 'EGP' ? Math.max(EXACT, fees.limit) : EXACT)
const within = (a: number, b: number, allowed: number) => Math.abs(a - b) <= allowed + 1e-6

// The comparison covers the last 60 days by default, or a whole calendar year (this one or last) when asked.
export type BillingRange = { key: string; since: string; until: string }

export function billingRanges(today: string): string[] {
  const year = Number(today.slice(0, 4))
  return ['recent', String(year), String(year - 1)]
}

export function billingRange(key: string | null | undefined, today: string): BillingRange {
  if (key && key !== 'recent' && billingRanges(today).includes(key)) {
    return { key, since: `${key}-01-01`, until: key === today.slice(0, 4) ? today : `${key}-12-31` }
  }
  return { key: 'recent', since: shiftDay(today, -RECENT_DAYS), until: today }
}

// The differences are shown a day, a week (Saturday to Friday, as the clinic's week runs) or a month at a time.
export const BILLING_VIEWS = ['day', 'week', 'month'] as const
export type BillingView = (typeof BILLING_VIEWS)[number]

export function billingView(key: string | null | undefined, range: BillingRange): BillingView {
  const chosen = BILLING_VIEWS.find((view) => view === key)
  return chosen ?? (range.key === 'recent' ? 'week' : 'month')
}

// Saturday is day 6 in UTC; a week is named by its Saturday.
export function periodOf(day: string, view: BillingView): string {
  if (view === 'day') return day
  if (view === 'month') return day.slice(0, 7)
  const weekday = new Date(`${day}T00:00:00Z`).getUTCDay()
  return shiftDay(day, -((weekday + 1) % 7))
}

export const weekEnd = (saturday: string) => shiftDay(saturday, 6)

// What each side shows for a day, so a period can be read as a whole and not only through its differences.
export type DayTotal = { date: string; currency: string; meta: number; notion: number }

// Lines look like «2390259507790144 = Ghazaly Clinic EGP»; anything else is ignored.
export function parseLinkedAccounts(text: string): LinkedAdAccount[] {
  return text
    .split('\n')
    .map((line) => line.match(/^\s*(?:act_)?(\d{1,20})\s*=\s*(.+?)\s*$/))
    .flatMap((match) => (match?.[1] && match[2] ? [{ accountId: match[1], notionAccount: match[2] }] : []))
}

type Input = {
  events: AdBillingEvent[]
  rows: LedgerRow[]
  accounts: LinkedAdAccount[]
  since: string
  today: string
  until?: string
  fees?: FeeRule
}

export const mismatchDate = (mismatch: BillingMismatch) => (mismatch.kind === 'notionOnly' ? mismatch.row.date : mismatch.event.date)

function dayTotals(events: AdBillingEvent[], rows: LedgerRow[]): DayTotal[] {
  const totals = new Map<string, DayTotal>()
  const add = (date: string, currency: string, side: 'meta' | 'notion', amount: number) => {
    if (!amount) return
    const key = `${date}|${currency}`
    const total = totals.get(key) ?? { date, currency, meta: 0, notion: 0 }
    total[side] += amount
    totals.set(key, total)
  }
  for (const event of events) add(event.date, event.currency, 'meta', event.amount)
  for (const row of rows) {
    add(row.date, 'EGP', 'notion', row.egp ?? 0)
    add(row.date, 'USD', 'notion', row.usd ?? 0)
  }
  return [...totals.values()].sort((a, b) => a.date.localeCompare(b.date))
}

// Several Meta payments on one day (5,000 and 1,000) can be a single Notion row (6,000); more than this many is too many to try.
const GROUP_CANDIDATES = 10

function findGroup(events: AdBillingEvent[], target: number, allowed: number): AdBillingEvent[] | null {
  const pool = events.slice(0, GROUP_CANDIDATES)
  for (let mask = 1; mask < 1 << pool.length; mask += 1) {
    if ((mask & (mask - 1)) === 0) continue
    const picked = pool.filter((_, index) => mask & (1 << index))
    if (
      within(
        picked.reduce((sum, item) => sum + item.amount, 0),
        target,
        allowed,
      )
    )
      return picked
  }
  return null
}

export function reconcile({ events, rows, accounts, since, today, until = today, fees }: Input): {
  matched: number
  mismatches: BillingMismatch[]
  days: DayTotal[]
} {
  const nameOf = new Map(accounts.map((account) => [account.accountId, account.notionAccount]))
  const linkedNames = new Set(nameOf.values())
  const adRows = rows
    .filter(
      (row) => row.date >= since && row.date <= until && AD_PLATFORMS.includes(row.platform) && row.accounts.some((name) => linkedNames.has(name)),
    )
    .sort((a, b) => a.date.localeCompare(b.date))
  const inRange = events
    .filter((item) => item.date >= since && item.date <= until && nameOf.has(item.accountId))
    .sort((a, b) => a.date.localeCompare(b.date))
  const accountOf = (event: AdBillingEvent) => nameOf.get(event.accountId) ?? ''
  const usedRows = new Set<string>()
  const usedEvents = new Set<string>()
  const mismatches: BillingMismatch[] = []
  let matched = 0
  const take = (event: AdBillingEvent, row: LedgerRow) => {
    usedEvents.add(event.id)
    usedRows.add(row.notionPageId)
  }
  const openRows = (event: AdBillingEvent) => adRows.filter((row) => row.accounts.includes(accountOf(event)) && !usedRows.has(row.notionPageId))
  // A row already tied to a Meta payment only matches that payment.
  const near = (row: LedgerRow, event: AdBillingEvent) => daysApart(row.date, event.date) <= SAME_PAYMENT_DAYS && !/Meta #/.test(row.notes)
  const closest = (candidates: LedgerRow[], event: AdBillingEvent) =>
    candidates.sort((a, b) => daysApart(a.date, event.date) - daysApart(b.date, event.date))[0]

  // 1. Rows the owner already tied to a payment.
  for (const event of inRange) {
    const row = openRows(event).find((candidate) => candidate.notes.includes(metaLink(event.id)) || candidate.notes.includes(metaKept(event.id)))
    if (!row) continue
    take(event, row)
    const allowed = tolerance(event.currency, fees)
    if (within(amountIn(row, event.currency), event.amount, allowed) || row.notes.includes(metaKept(event.id))) matched += 1
    else mismatches.push({ key: `amount:${event.id}`, kind: 'amount', event, row, notionAccount: accountOf(event) })
  }

  // 2. One payment, one row of the same amount (give or take the fee).
  for (const event of inRange) {
    if (usedEvents.has(event.id)) continue
    const allowed = tolerance(event.currency, fees)
    const row = closest(
      openRows(event).filter((candidate) => near(candidate, event) && within(amountIn(candidate, event.currency), event.amount, allowed)),
      event,
    )
    if (!row) continue
    take(event, row)
    matched += 1
  }

  // 3. Several payments that add up to one row, the same day first.
  for (const row of adRows) {
    if (usedRows.has(row.notionPageId) || /Meta #/.test(row.notes)) continue
    const open = inRange.filter((event) => !usedEvents.has(event.id) && row.accounts.includes(accountOf(event)) && near(row, event))
    for (const pool of [open.filter((event) => event.date === row.date), open]) {
      const byCurrency = new Map<string, AdBillingEvent[]>()
      for (const event of pool) byCurrency.set(event.currency, [...(byCurrency.get(event.currency) ?? []), event])
      const group = [...byCurrency].map(([currency, items]) => findGroup(items, amountIn(row, currency), tolerance(currency, fees))).find(Boolean)
      if (!group) continue
      for (const event of group) usedEvents.add(event.id)
      usedRows.add(row.notionPageId)
      matched += 1
      break
    }
  }

  // 4. What's left of Meta: a nearby row with another amount, or nothing in Notion.
  for (const event of inRange) {
    if (usedEvents.has(event.id)) continue
    const row = closest(
      openRows(event).filter((candidate) => near(candidate, event)),
      event,
    )
    if (row) {
      take(event, row)
      mismatches.push({ key: `amount:${event.id}`, kind: 'amount', event, row, notionAccount: accountOf(event) })
    } else mismatches.push({ key: `metaOnly:${event.id}`, kind: 'metaOnly', event, notionAccount: accountOf(event) })
  }

  // 5. What's left of Notion, except rows Meta may not show yet and rows whose payment could fall just before the range.
  const lagged = shiftDay(today, -META_LAG_DAYS)
  const settled = lagged < until ? lagged : until
  const windowStart = shiftDay(since, SAME_PAYMENT_DAYS)
  for (const row of adRows) {
    if (usedRows.has(row.notionPageId) || row.notes.includes(NOTION_KEPT) || row.date > settled || row.date < windowStart) continue
    const notionAccount = row.accounts.find((name) => linkedNames.has(name)) ?? ''
    mismatches.push({ key: `notionOnly:${row.notionPageId}`, kind: 'notionOnly', row, notionAccount })
  }
  mismatches.sort((a, b) => mismatchDate(b).localeCompare(mismatchDate(a)))
  return { matched, mismatches, days: dayTotals(inRange, adRows) }
}
