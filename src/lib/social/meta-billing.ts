import { scopeKinds, type AdBillingEvent, type BillingKind, type BillingScope } from '@/domain/ad-billing'
import { toCairoDate } from '@/lib/dates'

import { graphGet, MetaRejectedError } from './meta'

const MAX_PAGES = 10

const KIND_BY_EVENT: Record<string, BillingKind> = {
  funding_event_successful: 'funding',
  ad_account_billing_charge: 'charge',
}

type Activity = { event_type?: string; event_time?: string; extra_data?: string }
type Listing = { data?: Activity[]; paging?: { cursors?: { after?: string }; next?: string } }
type AccountInfo = { currency?: string; is_prepay_account?: boolean }
type FundingSource = { funding_source_details?: { type?: number } }

// Meta's payment method types; 1 is a bank or credit card.
const CARD_SOURCE = 1

// How a charge was paid, when its own record says: a card, or money already in the account's balance.
type PaidWith = 'card' | 'balance' | null

const CARD_WORDS = /credit|debit|card|visa|mastercard|meeza/i
const BALANCE_WORDS = /prepa|stored_balance|balance|fund|ad_credit|coupon/i
const FAILED_WORDS = /fail|declin|pending|cancel|refund/i

function paidWith(extra: Record<string, unknown>): PaidWith {
  const hint = ['payment_method', 'payment_option', 'funding_source', 'funding_source_type', 'payment_method_type', 'credential_type']
    .map((key) => extra[key])
    .find((value) => typeof value === 'string' && value !== '')
  if (typeof hint !== 'string') return null
  if (BALANCE_WORDS.test(hint)) return 'balance'
  if (CARD_WORDS.test(hint)) return 'card'
  return null
}

// A charge whose record names a status counts only when that status is a success.
function succeeded(extra: Record<string, unknown>): boolean {
  const status = ['payment_status', 'status'].map((key) => extra[key]).find((value) => typeof value === 'string')
  return typeof status !== 'string' || !FAILED_WORDS.test(status)
}

// Meta documents extra_data only as a JSON string, so the amount is read from the keys it has been seen to use.
// Like the account's own balance fields, the number is in the smallest unit of the currency (piastres, cents).
// A charge is kept only when it was paid by a bank card and succeeded: one its record says was paid from the balance, or
// that failed, is dropped, and one that says nothing follows the account's own payment method (paidByCard).
export function parseBillingActivity(accountId: string, currency: string, activity: Activity, paidByCard = true): AdBillingEvent | null {
  const kind = KIND_BY_EVENT[activity.event_type ?? '']
  if (!kind || !activity.event_time) return null
  let extra: Record<string, unknown> = {}
  try {
    const parsed: unknown = JSON.parse(activity.extra_data ?? '{}')
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) extra = parsed as Record<string, unknown>
  } catch {
    return null
  }
  if (kind === 'charge') {
    const method = paidWith(extra)
    if (!succeeded(extra) || method === 'balance' || (method === null && !paidByCard)) return null
  }
  const raw = ['amount', 'new_value', 'charge_amount', 'value'].map((key) => Number(extra[key])).find((value) => Number.isFinite(value) && value > 0)
  if (raw === undefined) return null
  const time = new Date(activity.event_time)
  if (Number.isNaN(time.getTime())) return null
  const reference = typeof extra.transaction_id === 'string' ? extra.transaction_id : String(Math.floor(time.getTime() / 1000))
  return {
    id: `${accountId}-${reference}`,
    accountId,
    kind,
    date: toCairoDate(time),
    amount: raw / 100,
    currency: typeof extra.currency === 'string' ? extra.currency : currency,
  }
}

// A whole year can hold thousands of activity lines (every edit is one), so it may read more pages.
export async function adAccountBilling(
  token: string,
  accountId: string,
  since: Date,
  until: Date,
  maxPages = MAX_PAGES,
  scope: BillingScope = 'auto',
): Promise<{ events: AdBillingEvent[]; complete: boolean }> {
  const account = await graphGet<AccountInfo>(token, `act_${accountId}`, { fields: 'currency,is_prepay_account' })
  const currency = account.currency ?? 'EGP'
  const wanted: BillingKind[] = scopeKinds(scope, account.is_prepay_account)
  const paidByCard = wanted.includes('charge') ? await accountPaysByCard(token, accountId, account.is_prepay_account) : false
  const events: AdBillingEvent[] = []
  let after: string | undefined
  for (let page = 0; page < maxPages; page += 1) {
    const listing = await graphGet<Listing>(token, `act_${accountId}/activities`, {
      fields: 'event_type,event_time,extra_data',
      since: String(Math.floor(since.getTime() / 1000)),
      until: String(Math.floor(until.getTime() / 1000)),
      limit: '200',
      ...(after ? { after } : {}),
    })
    for (const activity of listing.data ?? []) {
      const event = parseBillingActivity(accountId, currency, activity, paidByCard)
      if (event && wanted.includes(event.kind)) events.push(event)
    }
    after = listing.paging?.next ? listing.paging.cursors?.after : undefined
    if (!after) return { events, complete: true }
  }
  return { events, complete: false }
}

// Reading the payment method needs more than read access on some tokens; without it, a prepaid account is taken to pay from
// its balance and any other account by card.
async function accountPaysByCard(token: string, accountId: string, prepaid: boolean | undefined): Promise<boolean> {
  try {
    const source = await graphGet<FundingSource>(token, `act_${accountId}`, { fields: 'funding_source_details' })
    const type = source.funding_source_details?.type
    if (typeof type === 'number') return type === CARD_SOURCE
  } catch {
    // Falls through to the account's type below.
  }
  return prepaid !== true
}

export type AdAccountCheck = { accountId: string; name: string | null; problem: 'rejected' | 'unreachable' | null }

// Reads the account's name and one line of its activity, since the billing comparison needs both.
export async function checkAdAccount(token: string, accountId: string): Promise<AdAccountCheck> {
  try {
    const account = await graphGet<{ name?: string }>(token, `act_${accountId}`, { fields: 'name' })
    await graphGet<Listing>(token, `act_${accountId}/activities`, { fields: 'event_type', limit: '1' })
    return { accountId, name: account.name ?? null, problem: null }
  } catch (error) {
    return { accountId, name: null, problem: error instanceof MetaRejectedError ? 'rejected' : 'unreachable' }
  }
}
