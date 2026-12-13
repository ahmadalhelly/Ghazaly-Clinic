import { createHash } from 'node:crypto'

import type { Payload } from 'payload'

import {
  billingRange,
  metaLink,
  parseLinkedAccounts,
  reconcile,
  type AdBillingEvent,
  type BillingMismatch,
  type BillingRange,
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

export type MetaSetup = { token: string; accounts: LinkedAdAccount[]; autoAdd: boolean }

export type MetaComparison = {
  matched: number
  mismatches: BillingMismatch[]
  failedAccounts: LinkedAdAccount[]
  partialAccounts: LinkedAdAccount[]
  range: BillingRange
}

export async function loadMetaSetup(payload: Payload): Promise<MetaSetup | null> {
  const settings = await payload.findGlobal({ slug: 'integrations', depth: 0, overrideAccess: true, context: { revealSecrets: true } })
  const accounts = parseLinkedAccounts(settings.metaAdAccounts ?? '')
  if (!settings.metaAdsToken || accounts.length === 0) return null
  return { token: settings.metaAdsToken, accounts, autoAdd: settings.metaAutoAdd === true }
}

// An account Meta refuses is left out of the comparison, so its Notion rows aren't all reported as missing.
export async function compareWithMeta(setup: MetaSetup, rangeKey?: string | null): Promise<MetaComparison> {
  const today = toCairoDate(new Date())
  const range = billingRange(rangeKey, today)
  // A day either side covers the hour Cairo's clock moves in summer; events are then cut to the range by their Cairo date.
  const from = new Date(Date.parse(range.since) - DAY)
  const to = new Date(Math.min(Date.now(), Date.parse(range.until) + 2 * DAY))
  const pages = range.key === 'recent' ? undefined : YEAR_PAGES
  const results = await Promise.all(
    setup.accounts.map(async (account) => {
      try {
        return { account, ...(await adAccountBilling(setup.token, account.accountId, from, to, pages)) }
      } catch (error) {
        logger.warn('meta billing read failed', { account: account.accountId, error: String(error) })
        return { account, events: null, complete: false }
      }
    }),
  )
  const readable = results.flatMap((result) => (result.events ? [result.account] : []))
  const events = results.flatMap((result) => result.events ?? [])
  const rows = await getExpenses()
  return {
    ...reconcile({ events, rows, accounts: readable, since: range.since, until: range.until, today }),
    failedAccounts: results.filter((result) => !result.events).map((result) => result.account),
    partialAccounts: results.filter((result) => result.events && !result.complete).map((result) => result.account),
    range,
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
    notes: `${event.kind === 'funding' ? 'شحن رصيد' : 'فاتورة'} أضيفت من Meta · ${metaLink(event.id)}`,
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
  const { mismatches } = await compareWithMeta(setup)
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
