import { scopeKinds, type AdBillingEvent, type BillingKind, type BillingScope } from '@/domain/ad-billing'
import { toCairoDate } from '@/lib/dates'
import { logger } from '@/lib/logger'

import { graphGet, MetaRejectedError } from './meta'

const MAX_PAGES = 10

const KIND_BY_EVENT: Record<string, BillingKind> = {
  funding_event_successful: 'funding',
  ad_account_billing_charge: 'charge',
}

type Activity = { event_type?: string; event_time?: string; extra_data?: string }
type Listing<T> = { data?: T[]; paging?: { cursors?: { after?: string }; next?: string } }
type AccountInfo = { currency?: string; is_prepay_account?: boolean }

// One line of the account's payment history, as Meta's billing page lists it with its payment method and status.
export type Transaction = {
  id?: string
  time?: number | string
  amount?: { amount?: string | number; amount_in_hundredths?: string | number; currency?: string } | string | number
  status?: string
  payment_option?: string
  charge_type?: string
  billing_reason?: string
}

// How a charge was paid, when its own record says: a card, or money already in the account's balance.
type PaidWith = 'card' | 'balance' | null

const CARD_WORDS = /credit|debit|card|visa|mastercard|meeza/i
const BALANCE_WORDS = /prepa|stored_balance|balance|fund|ad_credit|coupon|credit_line|invoice/i
const FAILED_WORDS = /fail|declin|pending|cancel|refund|revers|void/i
// A top-up of the balance is a payment too; it is compared as a top-up, never as a card charge.
const TOP_UP_WORDS = /fund|top.?up|add_money|prepay/i

function paidWith(hint: unknown): PaidWith {
  if (typeof hint !== 'string' || hint === '') return null
  if (BALANCE_WORDS.test(hint)) return 'balance'
  if (CARD_WORDS.test(hint)) return 'card'
  return null
}

const activityMethod = (extra: Record<string, unknown>) =>
  paidWith(
    ['payment_method', 'payment_option', 'funding_source', 'funding_source_type', 'payment_method_type', 'credential_type']
      .map((key) => extra[key])
      .find((value) => typeof value === 'string' && value !== ''),
  )

// A charge whose record names a status counts only when that status is a success.
function succeeded(status: unknown): boolean {
  return typeof status !== 'string' || !FAILED_WORDS.test(status)
}

function readExtra(activity: Activity): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(activity.extra_data ?? '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {}
  } catch {
    return null
  }
}

// Meta documents extra_data only as a JSON string, so the amount is read from the keys it has been seen to use.
// Like the account's own balance fields, the number is in the smallest unit of the currency (piastres, cents).
// A charge is kept only when its record says a bank card paid it and nothing says it failed; a charge that names no method is
// dropped, since the account's payment history mixes card charges with money taken from the balance.
export function parseBillingActivity(accountId: string, currency: string, activity: Activity): AdBillingEvent | null {
  const kind = KIND_BY_EVENT[activity.event_type ?? '']
  if (!kind || !activity.event_time) return null
  const extra = readExtra(activity)
  if (!extra) return null
  if (kind === 'charge' && (activityMethod(extra) !== 'card' || !succeeded(extra.payment_status ?? extra.status))) return null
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

// A charge that names no payment method, so it can't be told apart from money taken from the balance.
export function isUnsureCharge(activity: Activity): boolean {
  if (KIND_BY_EVENT[activity.event_type ?? ''] !== 'charge') return false
  const extra = readExtra(activity)
  return extra !== null && activityMethod(extra) === null
}

const timeOf = (value: Transaction['time']) => {
  const time = typeof value === 'number' ? new Date(value * 1000) : new Date(value ?? '')
  return Number.isNaN(time.getTime()) ? null : time
}

function amountOf(value: Transaction['amount']): { amount: number; currency?: string } | null {
  if (typeof value === 'object' && value !== null) {
    const hundredths = Number(value.amount_in_hundredths)
    const amount = Number.isFinite(hundredths) && value.amount_in_hundredths !== undefined ? hundredths / 100 : Number(value.amount)
    return Number.isFinite(amount) && amount > 0 ? { amount, currency: value.currency } : null
  }
  const amount = Number(value)
  return Number.isFinite(amount) && amount > 0 ? { amount } : null
}

// A line of the payment history counts as a card charge only when a bank card paid it, its status is a success and it isn't a top-up.
export function parseTransaction(accountId: string, currency: string, transaction: Transaction): AdBillingEvent | null {
  if (paidWith(transaction.payment_option) !== 'card') return null
  if (typeof transaction.status !== 'string' || FAILED_WORDS.test(transaction.status)) return null
  if ([transaction.charge_type, transaction.billing_reason].some((value) => typeof value === 'string' && TOP_UP_WORDS.test(value))) return null
  const time = timeOf(transaction.time)
  const money = amountOf(transaction.amount)
  if (!time || !money) return null
  return {
    id: `${accountId}-${transaction.id ?? Math.floor(time.getTime() / 1000)}`,
    accountId,
    kind: 'charge',
    date: toCairoDate(time),
    amount: Math.round(money.amount * 100) / 100,
    currency: money.currency ?? currency,
  }
}

// Card charges come from the payment history, which names each line's method and status. When the token can't read it, the
// activity log is used, and a charge there that names no method is left out and counted, so the page can say so.
async function cardCharges(
  token: string,
  accountId: string,
  currency: string,
  since: Date,
  until: Date,
  maxPages: number,
): Promise<{ events: AdBillingEvent[]; complete: boolean } | null> {
  const events: AdBillingEvent[] = []
  let after: string | undefined
  try {
    for (let page = 0; page < maxPages; page += 1) {
      const listing = await graphGet<Listing<Transaction>>(token, `act_${accountId}/transactions`, {
        fields: 'id,time,amount,status,payment_option,charge_type,billing_reason',
        limit: '100',
        ...(after ? { after } : {}),
      })
      let older = false
      for (const transaction of listing.data ?? []) {
        const time = timeOf(transaction.time)
        if (time && time < since) older = true
        if (!time || time < since || time > until) continue
        const event = parseTransaction(accountId, currency, transaction)
        if (event) events.push(event)
      }
      after = listing.paging?.next ? listing.paging.cursors?.after : undefined
      if (!after || older) return { events, complete: true }
    }
    return { events, complete: false }
  } catch (error) {
    logger.info('meta payment history unavailable, using the activity log', { account: accountId, error: String(error) })
    return null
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
): Promise<{ events: AdBillingEvent[]; complete: boolean; unsureCharges: number }> {
  const account = await graphGet<AccountInfo>(token, `act_${accountId}`, { fields: 'currency,is_prepay_account' })
  const currency = account.currency ?? 'EGP'
  const wanted: BillingKind[] = scopeKinds(scope, account.is_prepay_account)
  const history = wanted.includes('charge') ? await cardCharges(token, accountId, currency, since, until, maxPages) : null
  const events: AdBillingEvent[] = [...(history?.events ?? [])]
  let unsureCharges = 0
  let sample: string[] | null = null
  let after: string | undefined
  for (let page = 0; page < maxPages; page += 1) {
    const listing = await graphGet<Listing<Activity>>(token, `act_${accountId}/activities`, {
      fields: 'event_type,event_time,extra_data',
      since: String(Math.floor(since.getTime() / 1000)),
      until: String(Math.floor(until.getTime() / 1000)),
      limit: '200',
      ...(after ? { after } : {}),
    })
    for (const activity of listing.data ?? []) {
      const event = parseBillingActivity(accountId, currency, activity)
      // With the payment history read, its card charges replace the activity log's.
      if (event && wanted.includes(event.kind) && !(history && event.kind === 'charge')) events.push(event)
      if (!history && wanted.includes('charge') && isUnsureCharge(activity)) {
        unsureCharges += 1
        sample ??= Object.keys(readExtra(activity) ?? {})
      }
    }
    after = listing.paging?.next ? listing.paging.cursors?.after : undefined
    if (!after) {
      // The keys only, no values, so the log shows what Meta sends without any amounts or ids.
      if (sample) logger.info('meta charges name no payment method', { account: accountId, count: unsureCharges, keys: sample })
      return { events, complete: history ? history.complete : true, unsureCharges }
    }
  }
  return { events, complete: false, unsureCharges }
}

export type AdAccountCheck = { accountId: string; name: string | null; problem: 'rejected' | 'unreachable' | null }

// Reads the account's name and one line of its activity, since the billing comparison needs both.
export async function checkAdAccount(token: string, accountId: string): Promise<AdAccountCheck> {
  try {
    const account = await graphGet<{ name?: string }>(token, `act_${accountId}`, { fields: 'name' })
    await graphGet<Listing<Activity>>(token, `act_${accountId}/activities`, { fields: 'event_type', limit: '1' })
    return { accountId, name: account.name ?? null, problem: null }
  } catch (error) {
    return { accountId, name: null, problem: error instanceof MetaRejectedError ? 'rejected' : 'unreachable' }
  }
}
