'use client'

import { useActionState, useEffect, useState } from 'react'

import { isBlankLedgerRow, LEDGER_MONTHS, type ExpenseEntry, type FundingEntry, type LedgerChoices, type LedgerMonth } from '@/domain/finance'

import { removeLedgerRow, saveExpenseRow, saveFundingRow, type LedgerFormState } from '../actions/finance'
import { monthLabel } from '../data/report-range'
import { Icon } from '../shell/Icon'
import { Card } from '../ui/Card'
import { Empty, Pill } from '../ui/Status'
import { asOptions, Choice } from './booking-fields'
import { ConfirmButton } from './ConfirmButton'

type Sheet = 'expense' | 'funding'

type Props = { expenses: ExpenseEntry[]; funding: FundingEntry[]; choices: LedgerChoices; months: string[]; current: string; today: string }

type Editing = { sheet: Sheet; row: ExpenseEntry | FundingEntry | null } | null

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

function amountOf(row: { egp: number | null; usd: number | null }): string {
  const parts = [row.egp ? `${number.format(row.egp)} ج.م` : '', row.usd ? `${number.format(row.usd)} $` : ''].filter(Boolean)
  return parts.join(' + ') || '—'
}

const monthOfDate = (date: string): LedgerMonth => LEDGER_MONTHS[Number(date.slice(5, 7)) - 1] ?? 'Jan'

export function FinanceLedger({ expenses, funding, choices, months, current, today }: Props) {
  const [sheet, setSheet] = useState<Sheet>('expense')
  const [month, setMonth] = useState(current)
  const [editing, setEditing] = useState<Editing>(null)
  const rows = (sheet === 'expense' ? expenses : funding)
    .filter((row) => row.month === month && !isBlankLedgerRow(row))
    .sort((a, b) => b.date.localeCompare(a.date))

  return (
    <Card
      span={12}
      title="دفتر المصروفات والتحويلات"
      help="نفس صفوف نوشن. أي إضافة أو تعديل أو حذف هنا بيتكتب في نوشن على طول، والتعديل متاح للمالك ولمن أعطاه صلاحية تعديل الأرقام المالية. الصفوف الفاضية اللي مفيهاش غير تاريخ مش بتظهر."
      action={
        <div className="gz-actions">
          <button type="button" className="gz-btn gz-btn--book gz-btn--sm" onClick={() => setEditing({ sheet: 'expense', row: null })}>
            <Icon name="plus" />
            فاتورة أو مصروف
          </button>
          <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={() => setEditing({ sheet: 'funding', row: null })}>
            <Icon name="plus" />
            تحويل
          </button>
        </div>
      }
    >
      <div className="gz-ledger-bar">
        <div className="gz-seg" role="group" aria-label="الدفتر">
          <button type="button" aria-pressed={sheet === 'expense'} onClick={() => setSheet('expense')}>
            المصروفات
          </button>
          <button type="button" aria-pressed={sheet === 'funding'} onClick={() => setSheet('funding')}>
            التحويلات
          </button>
        </div>
        <div className="gz-chips" role="group" aria-label="الشهر">
          {[...months].reverse().map((key) => (
            <button key={key} type="button" className="gz-chip" aria-pressed={key === month} onClick={() => setMonth(key)}>
              {key === current ? 'الشهر ده' : monthLabel(key)}
            </button>
          ))}
        </div>
      </div>
      {rows.length === 0 ? (
        <Empty title={sheet === 'expense' ? 'مفيش مصروفات متسجلة في الشهر ده' : 'مفيش تحويلات متسجلة في الشهر ده'} />
      ) : (
        <div className="gz-table-wrap">
          <table className="gz-table gz-ledger">
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>{sheet === 'expense' ? 'البند' : 'نوع الرصيد'}</th>
                {sheet === 'expense' && <th>الحساب</th>}
                <th>طريقة الدفع</th>
                <th>المبلغ</th>
                {sheet === 'expense' && <th>الحالة</th>}
                <th>ملاحظات</th>
                <th aria-label="تعديل" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.notionPageId}>
                  <td className="gz-ledger__date" dir="ltr">
                    {row.date}
                  </td>
                  <td data-label={sheet === 'expense' ? 'البند' : 'نوع الرصيد'}>{'platform' in row ? row.platform || '—' : row.balance || '—'}</td>
                  {'accounts' in row && <td data-label="الحساب">{row.accounts.join('، ') || '—'}</td>}
                  {row.method ? <td data-label="الدفع">{row.method}</td> : <td className="gz-ledger__blank">—</td>}
                  <td className="gz-num gz-ledger__amount">{amountOf(row)}</td>
                  {'status' in row &&
                    (row.status ? (
                      <td>
                        <Pill tone={row.isPaid ? 'ok' : 'warn'}>{row.status}</Pill>
                      </td>
                    ) : (
                      <td className="gz-ledger__blank">—</td>
                    ))}
                  {row.notes ? (
                    <td className="gz-ledger__notes" data-label="ملاحظات">
                      {row.notes}
                    </td>
                  ) : (
                    <td className="gz-ledger__blank">—</td>
                  )}
                  <td className="gz-ledger__actions">
                    <div className="gz-actions">
                      <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={() => setEditing({ sheet, row })}>
                        تعديل
                      </button>
                      <RemoveRow sheet={sheet} pageId={row.notionPageId} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <LedgerSheet editing={editing} choices={choices} today={today} onClose={() => setEditing(null)} />}
    </Card>
  )
}

function RemoveRow({ sheet, pageId }: { sheet: Sheet; pageId: string }) {
  const [state, action, pending] = useActionState<LedgerFormState, FormData>(removeLedgerRow, null)
  return (
    <form action={action}>
      <input type="hidden" name="sheet" value={sheet} />
      <input type="hidden" name="pageId" value={pageId} />
      <ConfirmButton className="gz-btn gz-btn--ghost gz-btn--sm" confirmLabel="أكد الحذف من نوشن" disabled={pending} title={state?.error}>
        {state?.error ? 'ما اتحذفش، جرّب تاني' : 'حذف'}
      </ConfirmButton>
    </form>
  )
}

function LedgerSheet({
  editing,
  choices,
  today,
  onClose,
}: {
  editing: NonNullable<Editing>
  choices: LedgerChoices
  today: string
  onClose: () => void
}) {
  const { sheet, row } = editing
  const [state, action, pending] = useActionState<LedgerFormState, FormData>(sheet === 'expense' ? saveExpenseRow : saveFundingRow, null)
  const [date, setDate] = useState(row?.date ?? today)
  const [monthName, setMonthName] = useState<string>(row?.monthName ?? monthOfDate(row?.date ?? today))
  const expense = row && 'platform' in row ? row : null
  const funding = row && 'balance' in row ? row : null
  const title = `${row ? 'تعديل' : 'إضافة'} ${sheet === 'expense' ? 'فاتورة أو مصروف' : 'تحويل'}`

  useEffect(() => {
    if (state?.ok) onClose()
  }, [state, onClose])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="gz-sheet-wrap" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <form className="gz-sheet" role="dialog" aria-modal="true" aria-labelledby="ledger-title" action={action}>
        <div className="gz-sheet-head">
          <h3 id="ledger-title">{title}</h3>
          <button type="button" className="gz-icon-btn" aria-label="اقفل" onClick={onClose}>
            <Icon name="x" />
          </button>
        </div>
        <input type="hidden" name="pageId" value={row?.notionPageId ?? ''} />
        <div className="gz-fields">
          <label className="gz-field">
            <span>{sheet === 'expense' ? 'تاريخ الدفع' : 'تاريخ التحويل'}</span>
            <input
              type="date"
              name="date"
              dir="ltr"
              required
              value={date}
              onChange={(event) => {
                setDate(event.target.value)
                if (event.target.value) setMonthName(monthOfDate(event.target.value))
              }}
            />
          </label>
          <label className="gz-field">
            <span>شهر الحساب</span>
            <select name="monthName" value={monthName} onChange={(event) => setMonthName(event.target.value)}>
              {LEDGER_MONTHS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {sheet === 'expense' ? (
          <div className="gz-fields">
            <Choice
              name="platform"
              label="البند (Platform)"
              options={asOptions(choices.expense.platforms)}
              defaultValue={expense?.platform ?? 'Facebook'}
            />
            <Choice name="status" label="الحالة" options={asOptions(choices.expense.statuses)} defaultValue={expense?.status ?? 'Paid ✅'} />
            <Choice name="method" label="طريقة الدفع" options={asOptions(choices.expense.methods)} defaultValue={expense?.method} />
          </div>
        ) : (
          <div className="gz-fields">
            <Choice name="balance" label="نوع الرصيد" options={asOptions(choices.funding.balances)} defaultValue={funding?.balance ?? 'رصيد جديد'} />
            <Choice name="method" label="طريقة التحويل" options={asOptions(choices.funding.methods)} defaultValue={funding?.method} />
          </div>
        )}
        <div className="gz-fields">
          <label className="gz-field">
            <span>المبلغ بالجنيه</span>
            <input name="egp" type="number" min={0} step="any" inputMode="decimal" dir="ltr" defaultValue={row?.egp ?? ''} />
          </label>
          <label className="gz-field">
            <span>المبلغ بالدولار</span>
            <input name="usd" type="number" min={0} step="any" inputMode="decimal" dir="ltr" defaultValue={row?.usd ?? ''} />
          </label>
          <Choice
            name="currency"
            label="العملة"
            options={asOptions(sheet === 'expense' ? choices.expense.currencies : choices.funding.currencies)}
            defaultValue={row?.currency}
            blank="حسب المبلغ"
          />
        </div>
        {sheet === 'expense' && (
          <fieldset className="gz-field">
            <span>الحساب (@)</span>
            {choices.expense.accounts.map((name) => (
              <label key={name} className="gz-columns__item">
                <input type="checkbox" className="gz-check" name="accounts" value={name} defaultChecked={expense?.accounts.includes(name) ?? false} />
                {name}
              </label>
            ))}
          </fieldset>
        )}
        <label className="gz-field">
          <span>ملاحظات</span>
          <textarea name="notes" maxLength={2000} defaultValue={row?.notes ?? ''} />
        </label>
        {state?.error && (
          <p className="gz-alert" data-tone="danger" role="alert">
            <Icon name="alert" />
            <span>
              <b>{state.error}</b>
            </span>
          </p>
        )}
        <button type="submit" className="gz-btn gz-btn--book" disabled={pending}>
          {pending ? 'جارٍ الحفظ…' : 'حفظ في نوشن'}
        </button>
      </form>
    </div>
  )
}
