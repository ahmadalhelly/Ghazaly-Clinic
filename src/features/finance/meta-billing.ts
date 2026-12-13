import { createHash } from 'node:crypto'

import type { Payload } from 'payload'

import {
  BILLING_SCOPES,
  billingRange,
  isYearRange,
  DEFAULT_FEE_LIMIT,
  metaLink,
  parseLinkedAccounts,
  reconcile,
  type AdBillingEvent,
  type BillingMismatch,
  type BillingRange,
  type BillingScope,
  type DayTotal,
  type FeeRule,
  type LinkedAdAccount,
} from '@/domain/ad-billing'
import { LEDGER_MONTHS, type ExpenseFields } from '@/domain/finance'
import { toCairoDate } from '@/lib/dates'
import { logger } from '@/lib/logger'
import { saveExpense } from '@/lib/notion/mutations'
import { getExpenses } from '@/lib/notion/queries'
import { adAccountBilling } from '@/lib/social/meta-billing'
import { notifyTeam } from '@/payload/alerts/notify-team'

const DAY = 86_400_000
const YEAR_PAGES = 60
const EDGE_DAYS = 4

export type MetaSetup = { token: string; accounts: LinkedAdAccount[]; autoAdd: boolean; scope: BillingScope; fees: FeeRule }

export type MetaComparison = {
  matched: number
  mismatches: BillingMismatch[]
  days: DayTotal[]
  failedAccounts: LinkedAdAccount[]
  partialAccounts: LinkedAdAccount[]
  // Accounts whose card charges Meta lists without a payment method, so they were left out.
  unsureAccounts: LinkedAdAccount[]
  range: BillingRange
  scope: BillingScope
  fees: FeeRule
}

export async function loadMetaSetup(payload: Payload): Promise<MetaSetup | null> {
  const settings = await payload.findGlobal({ slug: 'integrations', depth: 0, overrideAccess: true, context: { revealSecrets: true } })
  const accounts = parseLinkedAccounts(settings.metaAdAccounts ?? '')
  if (!settings.metaAdsToken || accounts.length === 0) return null
  const scope = BILLING_SCOPES.find((value) => value === settings.metaBillingScope) ?? 'auto'
  const limit = typeof settings.metaFeeLimit === 'number' && settings.metaFeeLimit >= 0 ? settings.metaFeeLimit : DEFAULT_FEE_LIMIT
  return {
    token: settings.metaAdsToken,
    accounts,
    autoAdd: settings.metaAutoAdd === true,
    scope,
    fees: { ignore: settings.metaIgnoreFees !== false, limit },
  }
}

// An account Meta refuses is left out of the comparison, so its Notion rows aren't all reported as missing.
export async function compareWithMeta(setup: MetaSetup, rangeKey?: string | null): Promise<MetaComparison> {
  const today = toCairoDate(new Date())
  const range = billingRange(rangeKey, today)
  // A few days either side are read too, so a payment near the period's edge still finds its row.
  const from = new Date(Date.parse(range.since) - EDGE_DAYS * DAY)
  const to = new Date(Math.min(Date.now(), Date.parse(range.until) + (EDGE_DAYS + 1) * DAY))
  const pages = isYearRange(range) ? YEAR_PAGES : undefined
  const results = await Promise.all(
    setup.accounts.map(async (account) => {
      try {
        return { account, ...(await adAccountBilling(setup.token, account.accountId, from, to, pages, setup.scope)) }
      } catch (error) {
        logger.warn('meta billing read failed', { account: account.accountId, error: String(error) })
        return { account, events: null, complete: false, unsureCharges: 0 }
      }
    }),
  )
  const readable = results.flatMap((result) => (result.events ? [result.account] : []))
  const events = results.flatMap((result) => result.events ?? [])
  const rows = await getExpenses()
  return {
    ...reconcile({ events, rows, accounts: readable, since: range.since, until: range.until, today, fees: setup.fees }),
    failedAccounts: results.filter((result) => !result.events).map((result) => result.account),
    partialAccounts: results.filter((result) => result.events && !result.complete).map((result) => result.account),
    unsureAccounts: results.filter((result) => result.unsureCharges > 0).map((result) => result.account),
    range,
    scope: setup.scope,
    fees: setup.fees,
  }
}

export function expenseFromEvent(event: AdBillingEvent, notionAccount: string): ExpenseFields {
  const dollars = event.currency !== 'EGP'
  return {
    monthName: LEDGER_MONTHS[Number(event.date.slice(5, 7)) - 1] ?? 'Jan',
    date: event.date,
    platform: 'Facebook',
    status: 'Paid ✅',
    method: '',
    egp: dollars ? null : event.amount,
    usd: dollars ? event.amount : null,
    currency: dollars ? '$' : 'EGP',
    accounts: [notionAccount],
    notes: `${event.kind === 'funding' ? 'شحن رصيد' : 'مدفوع بكارت بنكي'} أضيف من Meta · ${metaLink(event.id)}`,
  }
}

// The bell rings once for each new set of open differences, not on every run.
async function alertOwner(payload: Payload, open: BillingMismatch[]): Promise<void> {
  if (open.length === 0) return
  const digest = createHash('sha1')
    .update(
      open
        .map((mismatch) => mismatch.key)
        .sort()
        .join('|'),
    )
    .digest('hex')
    .slice(0, 12)
  const link = `/admin/budget?meta=${digest}#meta-billing`
  const { totalDocs } = await payload.count({ collection: 'alerts', where: { link: { equals: link } }, overrideAccess: true })
  if (totalDocs > 0) return
  const title = open.length === 1 ? 'فيه فرق بين ميتا ونوشن في مصروفات الإعلانات' : `فيه ${open.length} فروقات بين ميتا ونوشن في مصروفات الإعلانات`
  await notifyTeam(payload, 'financeMismatch', { title, link })
}

export async function syncMetaBilling(payload: Payload): Promise<{ added: number; open: number }> {
  const setup = await loadMetaSetup(payload)
  if (!setup) return { added: 0, open: 0 }
  const { mismatches } = await compareWithMeta(setup, 'recent')
  let added = 0
  const open: BillingMismatch[] = []
  for (const mismatch of mismatches) {
    if (setup.autoAdd && mismatch.kind === 'metaOnly') {
      try {
        await saveExpense(expenseFromEvent(mismatch.event, mismatch.notionAccount))
        added += 1
        continue
      } catch (error) {
        logger.warn('meta billing auto-add failed', { error: String(error) })
      }
    }
    open.push(mismatch)
  }
  await alertOwner(payload, open)
  return { added, open: open.length }
}
