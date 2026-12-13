import { describe, expect, it } from 'vitest'

import {
  billingRange,
  billingRanges,
  billingView,
  periodOf,
  metaKept,
  metaLink,
  NOTION_KEPT,
  parseLinkedAccounts,
  reconcile,
  scopeKinds,
  type AdBillingEvent,
  type LedgerRow,
} from '@/domain/ad-billing'
import { isUnsureCharge, parseBillingActivity, parseTransaction, type Transaction } from '@/lib/social/meta-billing'

const accounts = [{ accountId: '111', notionAccount: 'Ghazaly Clinic EGP2' }]
const base = { since: '2026-10-15', today: '2026-12-13' }

const event = (id: string, date: string, amount: number): AdBillingEvent => ({ id, accountId: '111', kind: 'funding', date, amount, currency: 'EGP' })

const row = (id: string, date: string, egp: number, notes = ''): LedgerRow => ({
  notionPageId: id,
  date,
  platform: 'Facebook',
  egp,
  usd: null,
  accounts: ['Ghazaly Clinic EGP2'],
  notes,
})

describe('linked ad accounts', () => {
  it('reads one account per line and skips anything else', () => {
    expect(parseLinkedAccounts('act_111 = Ghazaly Clinic EGP2\n  222=EGP ACC  \nhello\n= x')).toEqual([
      { accountId: '111', notionAccount: 'Ghazaly Clinic EGP2' },
      { accountId: '222', notionAccount: 'EGP ACC' },
    ])
  })
})

describe('Meta and Notion comparison', () => {
  it('matches a top-up to the Notion row of the same amount a day apart', () => {
    const result = reconcile({ ...base, accounts, events: [event('e1', '2026-12-12', 10000)], rows: [row('r1', '2026-12-11', 10000)] })
    expect(result).toMatchObject({ matched: 1, mismatches: [] })
  })

  it('reports a top-up missing in Notion, a different amount and a row Meta does not show', () => {
    const result = reconcile({
      ...base,
      accounts,
      events: [event('e1', '2026-12-01', 20000), event('e2', '2026-11-20', 5000)],
      rows: [row('r1', '2026-12-02', 15000), row('r2', '2026-11-05', 7000)],
    })
    expect(result.mismatches.map((mismatch) => mismatch.key).sort()).toEqual(['amount:e1', 'metaOnly:e2', 'notionOnly:r2'])
  })

  it('keeps the owner’s decisions written in the row notes', () => {
    const result = reconcile({
      ...base,
      accounts,
      events: [event('e1', '2026-12-01', 20000), event('e3', '2026-11-01', 9000)],
      rows: [
        row('r1', '2026-12-02', 15000, metaKept('e1')),
        row('r2', '2026-11-05', 7000, NOTION_KEPT),
        row('r3', '2026-11-25', 9000, metaLink('e3')),
      ],
    })
    expect(result).toMatchObject({ matched: 2, mismatches: [] })
  })

  it('leaves out other platforms, other accounts and rows still within Meta’s delay', () => {
    const result = reconcile({
      ...base,
      accounts,
      events: [],
      rows: [
        { ...row('r1', '2026-12-01', 100), platform: 'Tiktok' },
        { ...row('r2', '2026-12-01', 100), accounts: ['Mariem'] },
        row('r3', '2026-12-12', 100),
      ],
    })
    expect(result.mismatches).toEqual([])
  })

  it('uses a Notion row for one payment only', () => {
    const result = reconcile({
      ...base,
      accounts,
      events: [event('e1', '2026-12-01', 500), event('e2', '2026-12-02', 500)],
      rows: [row('r1', '2026-12-01', 500)],
    })
    expect(result.matched).toBe(1)
    expect(result.mismatches.map((mismatch) => mismatch.key)).toEqual(['metaOnly:e2'])
  })
})

describe('Meta activity parsing', () => {
  it('reads a funding event in minor units and the clinic day', () => {
    const parsed = parseBillingActivity('111', 'EGP', {
      event_type: 'funding_event_successful',
      event_time: '2026-12-11T23:30:00+0000',
      extra_data: JSON.stringify({ amount: 1000000, currency: 'EGP', transaction_id: 'tx-9' }),
    })
    expect(parsed).toEqual({ id: '111-tx-9', accountId: '111', kind: 'funding', date: '2026-12-12', amount: 10000, currency: 'EGP' })
  })

  it('keeps a charge only when its record says a bank card paid it and it went through', () => {
    const charge = (extra: Record<string, unknown>) =>
      parseBillingActivity('111', 'EGP', {
        event_type: 'ad_account_billing_charge',
        event_time: '2026-12-11T10:00:00+0000',
        extra_data: JSON.stringify({ new_value: 500000, currency: 'EGP', transaction_id: 'tx-1', ...extra }),
      })
    expect(charge({ payment_method: 'Credit card' })?.amount).toBe(5000)
    expect(charge({ payment_method: 'Prepaid funds' })).toBeNull()
    expect(charge({ payment_option: 'STORED_BALANCE' })).toBeNull()
    expect(charge({ payment_method: 'Visa', payment_status: 'Failed' })).toBeNull()
    expect(charge({ payment_method: 'Visa', status: 'completed' })?.kind).toBe('charge')
    // A charge that names no method may have come out of the balance, so it is left out and flagged.
    expect(charge({})).toBeNull()
    expect(isUnsureCharge({ event_type: 'ad_account_billing_charge', event_time: '2026-12-11T10:00:00+0000', extra_data: '{"new_value":1}' })).toBe(
      true,
    )
    expect(isUnsureCharge({ event_type: 'funding_event_successful', event_time: '2026-12-11T10:00:00+0000', extra_data: '{}' })).toBe(false)
  })

  it('reads card charges from the payment history and leaves out balance, failed and top-up lines', () => {
    const line = (extra: Partial<Transaction>) =>
      parseTransaction('111', 'EGP', {
        id: 'p-1',
        time: 1765447200,
        amount: { amount: '5000.00', amount_in_hundredths: '500000', currency: 'EGP' },
        status: 'completed',
        payment_option: 'credit_card',
        charge_type: 'threshold',
        ...extra,
      })
    expect(line({})).toEqual({ id: '111-p-1', accountId: '111', kind: 'charge', date: '2025-12-11', amount: 5000, currency: 'EGP' })
    expect(line({ payment_option: 'stored_balance' })).toBeNull()
    expect(line({ payment_option: undefined })).toBeNull()
    expect(line({ status: 'failed' })).toBeNull()
    expect(line({ status: undefined })).toBeNull()
    expect(line({ charge_type: 'prepay_funding' })).toBeNull()
  })

  it('ignores other events and unreadable extra data', () => {
    expect(
      parseBillingActivity('111', 'EGP', { event_type: 'update_ad_set_budget', event_time: '2026-12-11T10:00:00+0000', extra_data: '{}' }),
    ).toBeNull()
    expect(
      parseBillingActivity('111', 'EGP', { event_type: 'ad_account_billing_charge', event_time: '2026-12-11T10:00:00+0000', extra_data: 'oops' }),
    ).toBeNull()
  })
})

describe('comparison period', () => {
  it('offers the last twelve months, this year and last year, opening on this month', () => {
    const ranges = billingRanges('2026-12-13')
    expect(ranges.slice(0, 3)).toEqual(['2026-12', '2026-11', '2026-10'])
    expect(ranges.slice(-3)).toEqual(['2026-01', '2026', '2025'])
    expect(billingRange(null, '2026-12-13')).toEqual({ key: '2026-12', since: '2026-12-01', until: '2026-12-13' })
    expect(billingRange('2026-02', '2026-12-13')).toEqual({ key: '2026-02', since: '2026-02-01', until: '2026-02-28' })
    expect(billingRange('2025', '2026-12-13')).toEqual({ key: '2025', since: '2025-01-01', until: '2025-12-31' })
    expect(billingRange('2026', '2026-12-13')).toEqual({ key: '2026', since: '2026-01-01', until: '2026-12-13' })
    expect(billingRange('recent', '2026-12-13')).toEqual({ key: 'recent', since: '2026-10-14', until: '2026-12-13' })
    expect(billingRange('2019', '2026-12-13').key).toBe('2026-12')
  })

  it('matches a payment just before the month to a row inside it, and reports only what falls inside', () => {
    const result = reconcile({
      accounts,
      since: '2026-11-01',
      until: '2026-11-30',
      today: '2026-12-13',
      events: [event('edge', '2026-10-31', 4000), event('out', '2026-10-20', 900)],
      rows: [row('r-edge', '2026-11-01', 4000), row('r-early', '2026-11-02', 300)],
    })
    expect(result.matched).toBe(1)
    expect(result.mismatches.map((item) => item.key)).toEqual(['notionOnly:r-early'])
  })

  it('compares a past year only inside that year, up to its last day', () => {
    const result = reconcile({
      accounts,
      since: '2025-01-01',
      until: '2025-12-31',
      today: '2026-12-13',
      events: [event('in', '2025-06-01', 500), event('after', '2026-01-03', 700)],
      rows: [row('r-in', '2025-06-01', 500), row('r-late', '2025-12-30', 900), row('r-next', '2026-01-03', 700)],
    })
    expect(result.matched).toBe(1)
    expect(result.mismatches.map((item) => item.key)).toEqual(['notionOnly:r-late'])
  })
})

describe('payment fees, split payments and what is compared', () => {
  const fees = { ignore: true, limit: 20 }

  it('reads a small EGP gap as the payment provider’s fee only when asked', () => {
    const input = { ...base, accounts, events: [event('e1', '2026-12-01', 15000)], rows: [row('r1', '2026-12-01', 15002)] }
    expect(reconcile({ ...input, fees }).mismatches).toEqual([])
    expect(reconcile(input).mismatches.map((item) => item.key)).toEqual(['amount:e1'])
    expect(reconcile({ ...input, rows: [row('r1', '2026-12-01', 15040)], fees }).mismatches.map((item) => item.key)).toEqual(['amount:e1'])
  })

  it('counts two payments on one day that add up to one Notion row as a match', () => {
    const result = reconcile({
      ...base,
      accounts,
      events: [event('e1', '2026-12-05', 5000), event('e2', '2026-12-05', 1000), event('e3', '2026-12-05', 300)],
      rows: [row('r1', '2026-12-05', 6000)],
    })
    expect(result.matched).toBe(1)
    expect(result.mismatches.map((item) => item.key)).toEqual(['metaOnly:e3'])
  })

  it('adds up a split payment with its fee', () => {
    const result = reconcile({
      ...base,
      accounts,
      fees,
      events: [event('e1', '2026-12-05', 5000), event('e2', '2026-12-06', 1000)],
      rows: [row('r1', '2026-12-05', 6004)],
    })
    expect(result).toMatchObject({ matched: 1, mismatches: [] })
  })

  it('prefers a single payment of the same amount over a group', () => {
    const result = reconcile({
      ...base,
      accounts,
      events: [event('e1', '2026-12-05', 6000), event('e2', '2026-12-05', 5000), event('e3', '2026-12-05', 1000)],
      rows: [row('r1', '2026-12-05', 6000), row('r2', '2026-12-05', 6000)],
    })
    expect(result).toMatchObject({ matched: 2, mismatches: [] })
  })

  it('reads top-ups, invoices or both as chosen, and by account type otherwise', () => {
    expect(scopeKinds('auto', true)).toEqual(['funding'])
    expect(scopeKinds('auto', false)).toEqual(['charge'])
    expect(scopeKinds('auto', undefined)).toEqual(['funding', 'charge'])
    expect(scopeKinds('funding', false)).toEqual(['funding'])
    expect(scopeKinds('charge', false)).toEqual(['charge'])
    // A prepaid account's charges are paid from its funds, not by card, so they are never Paid lines.
    expect(scopeKinds('charge', true)).toEqual([])
    expect(scopeKinds('both', true)).toEqual(['funding'])
    expect(scopeKinds('both', false)).toEqual(['funding', 'charge'])
    expect(scopeKinds('both', undefined)).toEqual(['funding', 'charge'])
  })
})

describe('periods in the comparison table', () => {
  it('names a week by its Saturday and a month by its year and month', () => {
    expect(periodOf('2026-12-13', 'week')).toBe('2026-12-12')
    expect(periodOf('2026-12-12', 'week')).toBe('2026-12-12')
    expect(periodOf('2026-12-18', 'week')).toBe('2026-12-12')
    expect(periodOf('2026-12-13', 'month')).toBe('2026-12')
    expect(periodOf('2026-12-13', 'day')).toBe('2026-12-13')
  })

  it('opens a year by month and a month by week, unless chosen', () => {
    expect(billingView(null, billingRange('2026', '2026-12-13'))).toBe('month')
    expect(billingView(undefined, billingRange(null, '2026-12-13'))).toBe('week')
    expect(billingView(undefined, billingRange('2026-03', '2026-12-13'))).toBe('week')
    expect(billingView('day', billingRange('2026', '2026-12-13'))).toBe('day')
  })

  it('adds up each side by day', () => {
    const result = reconcile({
      ...base,
      accounts,
      events: [event('e1', '2026-12-05', 5000), event('e2', '2026-12-05', 1000)],
      rows: [row('r1', '2026-12-05', 6000), row('r2', '2026-12-07', 300)],
    })
    expect(result.days).toEqual([
      { date: '2026-12-05', currency: 'EGP', meta: 6000, notion: 6000 },
      { date: '2026-12-07', currency: 'EGP', meta: 0, notion: 300 },
    ])
  })
})
