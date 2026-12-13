import { describe, expect, it } from 'vitest'

import { isBlankLedgerRow, ledgerNet, type LedgerChoices } from '@/domain/finance'
import { fromExpenseFields, fromFundingFields, toExpenseEntry, toFundingEntry, toLedgerChoices } from '@/lib/notion/mappers'
import type { NotionPage } from '@/lib/notion/read-property'
import { parseExpenseForm, parseFundingForm } from '@/payload/admin/data/ledger-input'

const text = (value: string) => [{ plain_text: value }]
const option = (name: string) => ({ type: 'select', select: { name } })

function page(properties: NotionPage['properties']): NotionPage {
  return { id: 'page-1', created_time: '2026-12-01T10:00:00.000Z', properties }
}

const choices: LedgerChoices = {
  expense: {
    platforms: ['Facebook', 'Tiktok', 'Other'],
    statuses: ['pending ⏳', 'Paid ✅'],
    methods: ['Fawry', 'InstaPay'],
    currencies: ['EGP', '$'],
    accounts: ['Ghazaly Clinic EGP2', 'EGP ACC'],
  },
  funding: { balances: ['رصيد مرحل', 'رصيد جديد'], methods: ['InstaPay', 'Wise'], currencies: ['$', 'EGP'] },
}

function form(fields: Record<string, string | string[]>): FormData {
  const data = new FormData()
  for (const [key, value] of Object.entries(fields)) for (const item of [value].flat()) data.append(key, item)
  return data
}

const PAGE_ID = '2def0339-5721-8100-9000-000000000001'

describe('finance ledger rows from Notion', () => {
  it('reads every column of an ad invoice', () => {
    const entry = toExpenseEntry(
      page({
        month: { type: 'title', title: text('Dec') },
        Month: option('Dec'),
        'Payment Date': { type: 'date', date: { start: '2026-12-12', end: null } },
        Platform: option('Facebook'),
        Status: option('Paid ✅'),
        'Payment Method 💳 ': option('Fawry'),
        'Value 🇪🇬': { type: 'number', number: 10000 },
        'Value 🇺🇸': { type: 'number', number: null },
        'Currency💲': option('EGP'),
        '@': { type: 'multi_select', multi_select: [{ name: 'Ghazaly Clinic EGP2' }] },
        'Notes 📝': { type: 'rich_text', rich_text: text('شحن رصيد') },
      }),
    )
    expect(entry).toMatchObject({
      month: '2026-12',
      category: 'facebookAds',
      isPaid: true,
      monthName: 'Dec',
      date: '2026-12-12',
      method: 'Fawry',
      egp: 10000,
      usd: null,
      accounts: ['Ghazaly Clinic EGP2'],
      notes: 'شحن رصيد',
    })
  })

  it('reads a transfer and falls back to the date for the month label', () => {
    const entry = toFundingEntry(
      page({
        'Transfer date': { type: 'date', date: { start: '2026-11-29', end: null } },
        'Balance? 🧾': option('رصيد جديد'),
        'Payment method 💳': option('InstaPay'),
        'Value 🇪🇬': { type: 'number', number: 50000 },
      }),
    )
    expect(entry).toMatchObject({ month: '2026-11', monthName: 'Nov', balance: 'رصيد جديد', method: 'InstaPay', egp: 50000, isCarriedOver: false })
  })

  it('writes rows with the exact Notion column names, title included', () => {
    const expense = fromExpenseFields({
      monthName: 'Dec',
      date: '2026-12-12',
      platform: 'Facebook',
      status: 'Paid ✅',
      method: '',
      egp: 10000,
      usd: null,
      currency: 'EGP',
      accounts: ['EGP ACC'],
      notes: '',
    })
    expect(expense).toMatchObject({
      month: { title: [{ text: { content: 'Dec' } }] },
      Month: { select: { name: 'Dec' } },
      'Payment Date': { date: { start: '2026-12-12' } },
      'Payment Method 💳 ': { select: null },
      'Value 🇪🇬': { number: 10000 },
      '@': { multi_select: [{ name: 'EGP ACC' }] },
      'Notes 📝': { rich_text: [] },
    })
    const funding = fromFundingFields({
      monthName: 'Nov',
      date: '2026-11-29',
      balance: 'رصيد جديد',
      method: 'Wise',
      egp: null,
      usd: 300,
      currency: '$',
      notes: 'x',
    })
    expect(funding).toMatchObject({
      'Transfer date': { date: { start: '2026-11-29' } },
      'Currency 💲': { select: { name: '$' } },
      Notes: { rich_text: [{ text: { content: 'x' } }] },
    })
  })

  it('reads option lists from both sheet schemas', () => {
    const options = (...names: string[]) => names.map((name) => ({ name }))
    const read = toLedgerChoices(
      {
        Platform: { type: 'select', select: { options: options('Facebook') } },
        '@': { type: 'multi_select', multi_select: { options: options('EGP ACC') } },
      },
      { 'Balance? 🧾': { type: 'select', select: { options: options('رصيد مرحل') } } },
    )
    expect(read.expense.platforms).toEqual(['Facebook'])
    expect(read.expense.accounts).toEqual(['EGP ACC'])
    expect(read.funding.balances).toEqual(['رصيد مرحل'])
    expect(read.funding.methods).toEqual([])
  })
})

describe('finance ledger form input', () => {
  const invoice = {
    pageId: '',
    monthName: 'Dec',
    date: '2026-12-12',
    platform: 'Facebook',
    status: 'Paid ✅',
    method: 'Fawry',
    egp: '10000',
    usd: '',
    currency: '',
    accounts: ['Ghazaly Clinic EGP2'],
    notes: '',
  }

  it('accepts a new ad invoice and picks the currency from the amount', () => {
    const parsed = parseExpenseForm(form(invoice), choices.expense)
    expect(parsed).toEqual({
      ok: true,
      pageId: undefined,
      fields: expect.objectContaining({ egp: 10000, usd: null, currency: 'EGP', accounts: ['Ghazaly Clinic EGP2'] }),
    })
  })

  it('keeps the page id when editing a row', () => {
    const parsed = parseFundingForm(
      form({
        pageId: PAGE_ID,
        monthName: 'Nov',
        date: '2026-11-29',
        balance: 'رصيد جديد',
        method: 'Wise',
        egp: '',
        usd: '300',
        currency: '',
        notes: '',
      }),
      choices.funding,
    )
    expect(parsed).toMatchObject({ ok: true, pageId: PAGE_ID, fields: { usd: 300, currency: '$' } })
  })

  it('refuses options the sheet does not offer, a missing amount and a bad page id', () => {
    expect(parseExpenseForm(form({ ...invoice, method: 'Bitcoin' }), choices.expense).ok).toBe(false)
    expect(parseExpenseForm(form({ ...invoice, accounts: ['Someone else'] }), choices.expense).ok).toBe(false)
    expect(parseExpenseForm(form({ ...invoice, egp: '' }), choices.expense)).toEqual({ ok: false, error: 'اكتب المبلغ بالجنيه أو بالدولار' })
    expect(parseExpenseForm(form({ ...invoice, egp: '-5' }), choices.expense).ok).toBe(false)
    expect(parseExpenseForm(form({ ...invoice, pageId: 'not-a-page' }), choices.expense).ok).toBe(false)
    expect(parseExpenseForm(form({ ...invoice, monthName: 'December' }), choices.expense).ok).toBe(false)
  })
})

describe('ledger summary', () => {
  it('leaves out a row with nothing but its date', () => {
    expect(isBlankLedgerRow({ date: '2026-01-04', platform: '', accounts: [], method: '', egp: null, usd: null, status: '', notes: '' })).toBe(true)
    expect(isBlankLedgerRow({ date: '2026-01-04', platform: '', accounts: [], method: '', egp: 50, usd: null, status: '', notes: '' })).toBe(false)
  })

  it('works out a month’s or a whole year’s income less its expenses, as Notion does', () => {
    const money = (egp: number, usd = 0) => ({ egp, usd })
    const expenses = [
      { month: '2025-12', amount: money(500) },
      { month: '2026-11', amount: money(9000) },
      { month: '2026-12', amount: money(4000, 10) },
    ]
    const funding = [{ month: '2026-12', amount: money(3000) }]
    expect(ledgerNet(expenses, funding, '2026-12')).toEqual({ income: money(3000), spent: money(4000, 10), net: money(-1000, -10) })
    expect(ledgerNet(expenses, funding, '2026')).toEqual({ income: money(3000), spent: money(13000, 10), net: money(-10000, -10) })
    expect(ledgerNet(expenses, funding, '2026-10')).toEqual({ income: money(0), spent: money(0), net: money(0) })
  })
})
