import type { AdBillingEvent, BillingKind } from '@/domain/ad-billing'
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

// Meta documents extra_data only as a JSON string, so the amount is read from the keys it has been seen to use.
// Like the account's own balance fields, the number is in the smallest unit of the currency (piastres, cents).
export function parseBillingActivity(accountId: string, currency: string, activity: Activity): AdBillingEvent | null {
  const kind = KIND_BY_EVENT[activity.event_type ?? '']
  if (!kind || !activity.event_time) return null
  let extra: Record<string, unknown> = {}
  try {
    const parsed: unknown = JSON.parse(activity.extra_data ?? '{}')
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) extra = parsed as Record<string, unknown>
  } catch {
    return null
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
): Promise<{ events: AdBillingEvent[]; complete: boolean }> {
  const account = await graphGet<AccountInfo>(token, `act_${accountId}`, { fields: 'currency,is_prepay_account' })
  const currency = account.currency ?? 'EGP'
  // An account whose type can't be read keeps both kinds, so nothing paid is missed.
  const wanted: BillingKind[] = account.is_prepay_account === undefined ? ['funding', 'charge'] : account.is_prepay_account ? ['funding'] : ['charge']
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
      const event = parseBillingActivity(accountId, currency, activity)
      if (event && wanted.includes(event.kind)) events.push(event)
    }
    after = listing.paging?.next ? listing.paging.cursors?.after : undefined
    if (!after) return { events, complete: true }
  }
  return { events, complete: false }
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
