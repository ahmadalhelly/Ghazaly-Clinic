import { describe, expect, it } from 'vitest'

import { firstBlankRow, isBlankLedgerRow, summaryRowFor } from '@/lib/notion/ledger-rows'
import type { NotionPage } from '@/lib/notion/read-property'

const row = (id: string, month: string, extra: Record<string, unknown> = {}): NotionPage => ({
  id,
  created_time: '2026-01-04T12:29:26.000Z',
  properties: {
    month: { type: 'title', title: [{ plain_text: month }] },
    Month: { type: 'select', select: { name: month } },
    'Value 🇪🇬': { type: 'number', number: null },
    'Payment Date': { type: 'date', date: null },
    Platform: { type: 'select', select: null },
    '@': { type: 'multi_select', multi_select: [] },
    'Notes 📝': { type: 'rich_text', rich_text: [] },
    'Date Created': { type: 'last_edited_time', last_edited_time: '2026-12-13T23:10:04.925Z' },
    ...extra,
  } as NotionPage['properties'],
})

const filled = (id: string, month: string) => row(id, month, { 'Value 🇪🇬': { type: 'number', number: 10000 } })

describe('ledger blank rows', () => {
  it('treats a row with only its month as blank', () => {
    expect(isBlankLedgerRow(row('a', 'Dec'))).toBe(true)
    expect(isBlankLedgerRow(filled('b', 'Dec'))).toBe(false)
    expect(isBlankLedgerRow(row('c', 'Dec', { 'Notes 📝': { type: 'rich_text', rich_text: [{ plain_text: 'x' }] } }))).toBe(false)
  })

  it('fills the first blank row of the month in the order the sheet shows', () => {
    const pages = [filled('f1', 'Dec'), row('b3', 'Dec'), row('b1', 'Dec'), row('b2', 'Dec'), row('n1', 'Nov')]
    expect(firstBlankRow(pages, 'Dec', ['n1', 'f1', 'b1', 'b2', 'b3'])).toBe('b1')
    expect(firstBlankRow(pages, 'Jan', ['n1'])).toBeNull()
    expect(firstBlankRow([filled('f1', 'Dec')], 'Dec', ['f1'])).toBeNull()
  })

  it('finds the month in the yearly summary whether it is named in full or short', () => {
    const summary = [row('jan', 'January'), row('aug', 'Aug'), row('dec', 'Dec')]
    expect(summaryRowFor(summary, 'Jan', '2026-01-04')).toBe('jan')
    expect(summaryRowFor(summary, 'Dec', '2026-12-14')).toBe('dec')
    expect(summaryRowFor(summary, 'Mar', null)).toBeNull()
  })
})
