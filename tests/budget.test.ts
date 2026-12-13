import { describe, expect, it } from 'vitest'

import type { Booking } from '@/domain/booking'
import type { Expense, Funding } from '@/domain/finance'
import { toExpense, toFunding } from '@/lib/notion/mappers'
import type { NotionPage } from '@/lib/notion/read-property'
import { isReportsOnly } from '@/payload/access/permissions'
import { channelCosts, summarize } from '@/payload/admin/data/budget'
import { addTallies, byModerator, monthStats, rates, tally, UNASSIGNED } from '@/payload/admin/data/performance'
import { change, chartMonths, monthsEnding, parsePeriod, selectedMonths, shiftMonth } from '@/payload/admin/data/report-range'
import { niceScale } from '@/payload/admin/charts/format'
import { buildNav } from '@/payload/admin/shell/nav-model'

function row(properties: NotionPage['properties'], created = '2026-11-10T10:00:00.000Z'): NotionPage {
  return { id: 'row', created_time: created, properties }
}

const select = (name: string) => ({ type: 'select', select: { name } })
const number = (value: number) => ({ type: 'number', number: value })
const date = (start: string) => ({ type: 'date', date: { start, end: null } })

describe('finance mappers', () => {
  it('reads an ad payment with its category and status', () => {
    const expense = toExpense(
      row({
        Month: select('Nov'),
        Platform: select('Facebook'),
        'Value 🇪🇬': number(3000),
        Status: select('Paid ✅'),
        'Payment Date': date('2026-11-28'),
      }),
    )
    expect(expense).toMatchObject({
      month: '2026-11',
      category: 'facebookAds',
      amount: { egp: 3000, usd: 0 },
      isPaid: true,
    })
  })

  it('keeps a salary paid early next month in the month it is labelled with', () => {
    expect(toExpense(row({ Month: select('Oct'), 'Payment Date': date('2026-11-01') })).month).toBe('2026-10')
    expect(toExpense(row({ Month: select('Dec'), 'Payment Date': date('2027-01-03') })).month).toBe('2026-12')
  })

  it('falls back to the creation month and an "other" category', () => {
    expect(toExpense(row({ Platform: select('Printing') }))).toMatchObject({
      month: '2026-11',
      category: 'other',
      isPaid: false,
    })
  })

  it('marks carried-over balances on funding rows', () => {
    const funding = toFunding(
      row({
        Month: select('Nov'),
        'Value 🇺🇸': number(200),
        'Balance? 🧾': select('رصيد مرحل'),
      }),
    )
    expect(funding).toMatchObject({
      month: '2026-11',
      amount: { egp: 0, usd: 200 },
      isCarriedOver: true,
    })
  })
})

const expense = (month: string, category: Expense['category'], egp: number, isPaid = true): Expense => ({
  notionPageId: `${month}-${category}-${egp}`,
  month,
  category,
  amount: { egp, usd: 0 },
  isPaid,
})

const funding = (month: string, egp: number): Funding => ({
  notionPageId: month,
  month,
  amount: { egp, usd: 0 },
  isCarriedOver: false,
})

describe('budget summary', () => {
  const expenses = [
    expense('2026-11', 'facebookAds', 6000),
    expense('2026-11', 'instagramAds', 2000),
    expense('2026-11', 'moderation', 4000, false),
    expense('2026-11', 'tiktokAds', 1000),
    expense('2026-10', 'facebookAds', 5000),
  ]

  it('adds up every month in the range', () => {
    const summary = summarize(['2026-10', '2026-11'], expenses, [funding('2026-10', 6000), funding('2026-12', 1)])
    expect(summary.spent.egp).toBe(18000)
    expect(summary.funded.egp).toBe(6000)
  })

  it('totals a month and ranks where the money went', () => {
    const summary = summarize(['2026-11'], expenses, [funding('2026-11', 15000)])
    expect(summary.spent.egp).toBe(13000)
    expect(summary.pending.egp).toBe(4000)
    expect(summary.remaining.egp).toBe(2000)
    expect(summary.categories.map((item) => item.category)).toEqual(['facebookAds', 'moderation', 'instagramAds', 'tiktokAds'])
  })

  it('divides each ad channel by the bookings it brought', () => {
    const summary = summarize(['2026-11'], expenses, [])
    const costs = channelCosts(summary, { facebook: 1, instagram: 1, messenger: 1, whatsapp: 1 })
    expect(costs).toEqual([
      {
        key: 'meta',
        spent: { egp: 8000, usd: 0 },
        bookings: 3,
        costPerBooking: 2667,
      },
      {
        key: 'tiktok',
        spent: { egp: 1000, usd: 0 },
        bookings: 0,
        costPerBooking: null,
      },
    ])
    expect(channelCosts(summary, null)[0]).toMatchObject({
      bookings: null,
      costPerBooking: null,
    })
  })
})

describe('report ranges', () => {
  it('walks months across the year boundary', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
    expect(monthsEnding('2026-02', 3)).toEqual(['2025-12', '2026-01', '2026-02'])
  })

  it('accepts only offered spans and months inside the loaded window', () => {
    const window = monthsEnding('2026-12', 13)
    expect(parsePeriod({ period: '12' }, window)).toEqual({ kind: 'span', count: 12 })
    expect(parsePeriod({ period: '5' }, window)).toEqual({ kind: 'span', count: 1 })
    expect(parsePeriod({ month: '2026-11' }, window)).toEqual({ kind: 'month', month: '2026-11' })
    expect(parsePeriod({ month: '2026-11', against: '2026-10' }, window)).toEqual({ kind: 'compare', month: '2026-11', against: '2026-10' })
    expect(parsePeriod({ month: '2024-01' }, window)).toEqual({ kind: 'span', count: 1 })
    expect(parsePeriod({ month: '2026-11', against: '2026-11' }, window)).toEqual({ kind: 'month', month: '2026-11' })
    expect(parsePeriod({}, window)).toEqual({ kind: 'span', count: 1 })
    expect(parsePeriod({}, window, '6')).toEqual({ kind: 'span', count: 6 })
    expect(parsePeriod({}, window, 'last')).toEqual({ kind: 'month', month: shiftMonth(window.at(-1) ?? '', -1) })
    expect(parsePeriod({ period: '3' }, window, '12')).toEqual({ kind: 'span', count: 3 })
  })

  it('shows half a year of trend around a single month or a comparison', () => {
    expect(selectedMonths({ kind: 'span', count: 3 }, '2026-12')).toEqual(['2026-10', '2026-11', '2026-12'])
    expect(chartMonths({ kind: 'month', month: '2026-11' }, '2026-12')).toEqual(monthsEnding('2026-11', 6))
    expect(chartMonths({ kind: 'compare', month: '2026-12', against: '2026-01' }, '2026-12')).toEqual(monthsEnding('2026-12', 12))
  })

  it('reads a change against the compared month, with costs rising as bad news', () => {
    expect(change(120, 100, '2026-10')).toMatchObject({ tone: 'up' })
    expect(change(120, 100, '2026-10', 'bad')).toMatchObject({ tone: 'down' })
    expect(change(5, 0, '2026-10')?.tone).toBe('up')
    expect(change(null, 3, '2026-10')).toBeUndefined()
  })

  it('picks round axis steps', () => {
    expect(niceScale(0, 87)).toEqual({ low: 0, high: 100, step: 25 })
    expect(niceScale(0, 0)).toEqual({ low: 0, high: 4, step: 1 })
    expect(niceScale(0, 3)).toEqual({ low: 0, high: 3, step: 1 })
  })
})

const TODAY = '2026-12-13'
const visit = (fields: Partial<Booking>) =>
  ({ status: 'new', attendance: 'unknown', outcome: 'unknown', source: 'facebook', date: '2026-12-02', ...fields }) as Booking

describe('moderation performance', () => {
  const bookings = [
    visit({ registeredBy: 'Mariem', attendance: 'attended', outcome: 'done' }),
    visit({ registeredBy: 'Mariem', attendance: 'attended' }),
    visit({ registeredBy: 'Mariem', attendance: 'noShow' }),
    visit({ registeredBy: 'Ayat', attendance: 'attended', outcome: 'done' }),
    visit({ registeredBy: null, status: 'cancelled' }),
  ]

  it('counts attendance and conversion to operations', () => {
    const counts = tally(bookings, TODAY)
    expect(counts).toMatchObject({ bookings: 5, attended: 3, noShow: 1, operations: 2, cancelled: 1 })
    expect(rates(counts)).toEqual({ attendanceRate: 75, conversionRate: 67 })
    expect(addTallies([counts, counts]).bookings).toBe(10)
  })

  it('treats a done operation as attended so conversion never passes 100%', () => {
    const counts = tally([visit({ outcome: 'done' }), visit({ attendance: 'noShow', outcome: 'done' }), visit({ attendance: 'attended' })], TODAY)
    expect(counts).toMatchObject({ attended: 3, noShow: 0, operations: 2 })
    expect(rates(counts)).toEqual({ attendanceRate: 100, conversionRate: 67 })
  })

  it('counts unrecorded past bookings against attendance and skips upcoming or postponed ones', () => {
    const counts = tally(
      [
        visit({ attendance: 'attended' }),
        visit({ outcome: 'done', date: null }),
        visit({}),
        visit({}),
        visit({ date: '2026-12-20' }),
        visit({ attendance: 'postponed' }),
        visit({ status: 'cancelled' }),
      ],
      TODAY,
    )
    expect(counts).toMatchObject({ bookings: 7, due: 4, attended: 2, unrecorded: 2, noShow: 0, operations: 1 })
    expect(rates(counts)).toEqual({ attendanceRate: 50, conversionRate: 50 })
  })

  it('ranks moderators by operations and keeps unregistered bookings visible', () => {
    const rows = byModerator([monthStats('2026-11', bookings.slice(0, 2), TODAY), monthStats('2026-12', bookings.slice(2), TODAY)])
    expect(rows.map((row) => row.name)).toEqual(['Mariem', 'Ayat', UNASSIGNED])
    expect(rows[0]).toMatchObject({ bookings: 3, operations: 1, attendanceRate: 67, conversionRate: 50 })
  })
})

describe('reports-only account', () => {
  const doctor = {
    collection: 'users',
    isOwner: false,
    role: { permissions: ['performance', 'finance'] },
  } as never
  const manager = {
    collection: 'users',
    isOwner: false,
    role: { permissions: ['bookings', 'finance'] },
  } as never

  it('sees only the two report pages', () => {
    expect(isReportsOnly(doctor)).toBe(true)
    expect(isReportsOnly(manager)).toBe(false)
    const nav = buildNav({
      adminRoute: '/admin',
      permissions: { collections: {}, globals: {} } as never,
      user: doctor,
    })
    expect(nav.flatMap((hub) => hub.tabs.map((tab) => tab.href))).toEqual(['/admin/reports', '/admin/budget'])
  })
})
