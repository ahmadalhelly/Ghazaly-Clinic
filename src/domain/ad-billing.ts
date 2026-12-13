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
const sameAmount = (a: number, b: number) => Math.abs(a - b) < 0.5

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

// Lines look like «2390259507790144 = Ghazaly Clinic EGP»; anything else is ignored.
export function parseLinkedAccounts(text: string): LinkedAdAccount[] {
  return text
    .split('\n')
    .map((line) => line.match(/^\s*(?:act_)?(\d{1,20})\s*=\s*(.+?)\s*$/))
    .flatMap((match) => (match?.[1] && match[2] ? [{ accountId: match[1], notionAccount: match[2] }] : []))
}

type Input = { events: AdBillingEvent[]; rows: LedgerRow[]; accounts: LinkedAdAccount[]; since: string; today: string; until?: string }

export function reconcile({ events, rows, accounts, since, today, until = today }: Input): { matched: number; mismatches: BillingMismatch[] } {
  const nameOf = new Map(accounts.map((account) => [account.accountId, account.notionAccount]))
  const linkedNames = new Set(nameOf.values())
  const adRows = rows.filter(
    (row) => row.date >= since && row.date <= until && AD_PLATFORMS.includes(row.platform) && row.accounts.some((name) => linkedNames.has(name)),
  )
  const used = new Set<string>()
  const mismatches: BillingMismatch[] = []
  let matched = 0

  for (const event of events.filter((item) => item.date >= since && item.date <= until).sort((a, b) => a.date.localeCompare(b.date))) {
    const notionAccount = nameOf.get(event.accountId)
    if (!notionAccount) continue
    const open = adRows.filter((row) => row.accounts.includes(notionAccount) && !used.has(row.notionPageId))
    const linked = open.find((row) => row.notes.includes(metaLink(event.id)) || row.notes.includes(metaKept(event.id)))
    const near = (row: LedgerRow) => daysApart(row.date, event.date) <= SAME_PAYMENT_DAYS && !/Meta #/.test(row.notes)
    const row =
      linked ?? open.find((candidate) => near(candidate) && sameAmount(amountIn(candidate, event.currency), event.amount)) ?? open.find(near)
    if (!row) {
      mismatches.push({ key: `metaOnly:${event.id}`, kind: 'metaOnly', event, notionAccount })
      continue
    }
    used.add(row.notionPageId)
    if (sameAmount(amountIn(row, event.currency), event.amount) || row.notes.includes(metaKept(event.id))) matched += 1
    else mismatches.push({ key: `amount:${event.id}`, kind: 'amount', event, row, notionAccount })
  }

  const lagged = shiftDay(today, -META_LAG_DAYS)
  const settled = lagged < until ? lagged : until
  const windowStart = shiftDay(since, SAME_PAYMENT_DAYS)
  for (const row of adRows) {
    if (used.has(row.notionPageId) || row.notes.includes(NOTION_KEPT) || row.date > settled || row.date < windowStart) continue
    const notionAccount = row.accounts.find((name) => linkedNames.has(name)) ?? ''
    mismatches.push({ key: `notionOnly:${row.notionPageId}`, kind: 'notionOnly', row, notionAccount })
  }
  return { matched, mismatches }
}
