'use client'

import { useActionState, useState } from 'react'

import {
  amountIn,
  BILLING_SCOPES,
  BILLING_VIEWS,
  mismatchDate,
  periodOf,
  weekEnd,
  type BillingMismatch,
  type BillingRange,
  type BillingScope,
  type BillingView,
  type DayTotal,
  type FeeRule,
  type LedgerRow,
  type LinkedAdAccount,
} from '@/domain/ad-billing'

import { resolveMetaMismatch, saveMetaCompareSettings, type LedgerFormState } from '../actions/finance'
import { monthLabel } from '../data/report-range'
import { Card } from '../ui/Card'
import { Empty, Pill, type Tone } from '../ui/Status'
import { Select } from '../ui/Select'

export type MetaBillingState =
  | { state: 'notLinked'; settingsHref: string | null }
  | { state: 'failed' }
  | {
      state: 'ready'
      matched: number
      mismatches: BillingMismatch[]
      days: DayTotal[]
      view: BillingView
      failedAccounts: LinkedAdAccount[]
      partialAccounts: LinkedAdAccount[]
      unsureAccounts: LinkedAdAccount[]
      range: BillingRange
      ranges: string[]
      autoAdd: boolean
      scope: BillingScope
      fees: FeeRule
    }

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
const money = (amount: number, currency: string) =>
  currency === 'EGP' ? `${number.format(amount)} ج.م` : `${number.format(amount)} ${currency === 'USD' ? '$' : currency}`

const SCOPE_LABEL: Record<BillingScope, string> = {
  auto: 'حسب طريقة دفع الحساب',
  funding: 'الشحن بس',
  charge: 'المدفوع بكارت بنكي بس',
  both: 'الشحن والمدفوع بكارت بنكي',
}

// What each choice compares, in a line under the form.
const SCOPE_HINT: Record<BillingScope, string> = {
  auto: 'الحساب المشحون مسبقًا بيتقارن شحنه، والحساب اللي بيدفع بكارت بيتقارن المدفوع منه بالكارت.',
  funding: 'الفلوس اللي اتشحنت في رصيد الحسابات بس.',
  charge: 'اللي اتدفع بكارت بنكي وحالته ناجحة بس. اللي اتدفع من رصيد الشحن مش بيتحسب.',
  both: 'الشحن، واللي اتدفع بكارت بنكي وحالته ناجحة.',
}

const rangeLabel = (key: string) => (/^\d{4}$/.test(key) ? `سنة ${key}` : key === 'recent' ? 'آخر 60 يوم' : monthLabel(key))

const VIEW_LABEL: Record<BillingView, string> = { day: 'يومي', week: 'أسبوعي', month: 'شهري' }

function periodLabel(key: string, view: BillingView): string {
  if (view === 'month') return monthLabel(key)
  if (view === 'week') return `أسبوع ${key} لـ ${weekEnd(key)}`
  return key
}

type Group = { key: string; mismatches: BillingMismatch[]; totals: { currency: string; meta: number; notion: number }[] }

// Every period with a difference gets its own heading, with what each side shows for the whole period.
function groupByPeriod(mismatches: BillingMismatch[], days: DayTotal[], view: BillingView): Group[] {
  const groups = new Map<string, Group>()
  for (const mismatch of mismatches) {
    const key = periodOf(mismatchDate(mismatch), view)
    const group = groups.get(key) ?? { key, mismatches: [], totals: [] }
    group.mismatches.push(mismatch)
    groups.set(key, group)
  }
  for (const day of days) {
    const group = groups.get(periodOf(day.date, view))
    if (!group) continue
    const total = group.totals.find((item) => item.currency === day.currency)
    if (total) {
      total.meta += day.meta
      total.notion += day.notion
    } else group.totals.push({ currency: day.currency, meta: day.meta, notion: day.notion })
  }
  return [...groups.values()].sort((a, b) => b.key.localeCompare(a.key))
}

function PeriodHeading({ group, view }: { group: Group; view: BillingView }) {
  return (
    <tr className="gz-meta-table__period">
      <th colSpan={6} scope="rowgroup">
        <span className="gz-meta-table__period-name">{periodLabel(group.key, view)}</span>
        <span className="gz-meta-table__period-sums">
          {group.totals.map((total) => (
            <span key={total.currency}>
              ميتا {money(total.meta, total.currency)} · نوشن {money(total.notion, total.currency)}
            </span>
          ))}
          <span>
            {group.mismatches.length} {group.mismatches.length === 1 ? 'فرق' : 'فروقات'}
          </span>
        </span>
      </th>
    </tr>
  )
}

const KIND: Record<BillingMismatch['kind'], { label: string; tone: Tone }> = {
  metaOnly: { label: 'في ميتا بس', tone: 'warn' },
  amount: { label: 'مبلغ مختلف', tone: 'danger' },
  notionOnly: { label: 'في نوشن بس', tone: 'info' },
}

const CHOICES: Record<BillingMismatch['kind'], { choice: string; label: string; ghost?: boolean }[]> = {
  metaOnly: [{ choice: 'add', label: 'ضيفه لنوشن' }],
  amount: [
    { choice: 'meta', label: 'اعتمد رقم ميتا' },
    { choice: 'notion', label: 'اعتمد رقم نوشن', ghost: true },
  ],
  notionOnly: [
    { choice: 'notion', label: 'سيبه زي ما هو' },
    { choice: 'remove', label: 'احذفه من نوشن', ghost: true },
  ],
}

function Side({ amount, date }: { amount: string; date: string }) {
  return (
    <>
      <span className="gz-meta-table__amount">{amount}</span>
      <small className="gz-meta-table__date" dir="ltr">
        {date}
      </small>
    </>
  )
}

function notionAmount(row: LedgerRow, currency?: string): string {
  if (currency) return money(amountIn(row, currency), currency)
  return [row.egp ? money(row.egp, 'EGP') : '', row.usd ? money(row.usd, 'USD') : ''].filter(Boolean).join(' + ') || '—'
}

function MismatchRow({ mismatch, range }: { mismatch: BillingMismatch; range: string }) {
  const [state, action, pending] = useActionState<LedgerFormState, FormData>(resolveMetaMismatch, null)
  const event = mismatch.kind === 'notionOnly' ? null : mismatch.event
  const row = mismatch.kind === 'metaOnly' ? null : mismatch.row
  const gap = mismatch.kind === 'amount' ? amountIn(mismatch.row, mismatch.event.currency) - mismatch.event.amount : null
  return (
    <tr>
      <td className="gz-meta-table__kind">
        <Pill tone={KIND[mismatch.kind].tone}>{KIND[mismatch.kind].label}</Pill>
        {event && <small>{event.kind === 'funding' ? 'شحن رصيد' : 'مدفوع بكارت'}</small>}
      </td>
      <td data-label="الحساب">{mismatch.notionAccount}</td>
      {event ? (
        <td className="gz-num" data-label="ميتا">
          <Side amount={money(event.amount, event.currency)} date={event.date} />
        </td>
      ) : (
        <td className="gz-meta-table__blank">—</td>
      )}
      {row ? (
        <td className="gz-num" data-label="نوشن">
          <Side amount={notionAmount(row, event?.currency)} date={row.date} />
        </td>
      ) : (
        <td className="gz-meta-table__blank">—</td>
      )}
      {gap !== null && event ? (
        <td className="gz-num gz-meta-table__gap" data-label="الفرق" dir="ltr">
          {gap > 0 ? '+' : '−'}
          {money(Math.abs(gap), event.currency)}
        </td>
      ) : (
        <td className="gz-meta-table__blank">—</td>
      )}
      <td className="gz-meta-table__actions">
        <form action={action} aria-busy={pending || undefined}>
          <input type="hidden" name="key" value={mismatch.key} />
          <input type="hidden" name="range" value={range} />
          <div className="gz-actions">
            {CHOICES[mismatch.kind].map((option) => (
              <button
                key={option.choice}
                type="submit"
                name="choice"
                value={option.choice}
                disabled={pending}
                className={`gz-btn gz-btn--sm ${option.ghost ? 'gz-btn--ghost' : 'gz-btn--book'}`}
              >
                {option.label}
              </button>
            ))}
          </div>
          {state?.error && (
            <small className="gz-test" data-tone="danger" role="alert">
              {state.error}
            </small>
          )}
        </form>
      </td>
    </tr>
  )
}

// The choices are held here, so they stay as picked after saving; React would otherwise reset the form to the values it
// opened with, and the old choice would show again as if the save hadn't worked.
function CompareSettings({ scope, fees }: { scope: BillingScope; fees: FeeRule }) {
  const [state, action, pending] = useActionState<LedgerFormState, FormData>(saveMetaCompareSettings, null)
  const [picked, setPicked] = useState<BillingScope>(scope)
  const [ignore, setIgnore] = useState(fees.ignore)
  const [limit, setLimit] = useState(String(fees.limit))
  return (
    <form className="gz-meta-settings" action={action} aria-busy={pending || undefined}>
      <label className="gz-field">
        <span>إيه اللي يتقارن من ميتا</span>
        <Select
          name="scope"
          value={picked}
          title="تقارن إيه"
          options={BILLING_SCOPES.map((value) => ({ value, label: SCOPE_LABEL[value] }))}
          onChange={(value) => setPicked(value as BillingScope)}
        />
      </label>
      <label className="gz-columns__item gz-meta-settings__fees">
        <input type="checkbox" className="gz-check" name="ignoreFees" checked={ignore} onChange={(event) => setIgnore(event.target.checked)} />
        تجاهل رسوم الدفع
      </label>
      <label className="gz-field gz-meta-settings__limit">
        <span>لحد كام جنيه</span>
        <input
          type="number"
          name="feeLimit"
          inputMode="numeric"
          min={0}
          max={500}
          step={1}
          className="gz-num"
          value={limit}
          onChange={(event) => setLimit(event.target.value)}
        />
      </label>
      <button type="submit" className="gz-btn gz-btn--ghost gz-btn--sm" disabled={pending}>
        {pending ? 'جارٍ الحفظ…' : 'احفظ وقارن'}
      </button>
      {state && (
        <small className="gz-test" data-tone={state.ok ? 'ok' : 'danger'} role="status">
          {state.ok ? 'اتحفظ' : state.error}
        </small>
      )}
      <small className="gz-meta-settings__hint">{SCOPE_HINT[picked]}</small>
    </form>
  )
}

export function MetaBillingCard(props: MetaBillingState) {
  const help =
    'بيقارن الشحن أو المدفوع بكارت بنكي (الناجح بس) في الحسابات الإعلانية المربوطة بصفوف فيسبوك وإنستجرام في شيت المصروفات، شهر بشهر أو سنة كاملة تختارها. كذا دفعة في نفس اليوم مجموعها زي صف واحد في نوشن بتتحسب متطابقة، وفرق الرسوم الصغير بيتجاهل لو مفعّل. أي قرار هنا بيتكتب في ملاحظات الصف في نوشن.'
  if (props.state === 'notLinked')
    return (
      <Card span={12} id="meta-billing" title="ميتا ونوشن" help={help}>
        <Empty title="الحساب الإعلاني لسه مش مربوط">
          {props.settingsHref && (
            <a className="gz-btn gz-btn--ghost gz-btn--sm" href={props.settingsHref}>
              اربطه من التكاملات
            </a>
          )}
        </Empty>
      </Card>
    )
  if (props.state === 'failed')
    return (
      <Card span={12} id="meta-billing" title="ميتا ونوشن" help={help}>
        <Empty title="تعذّر المقارنة دلوقتي، جرّب تاني بعد شوية" />
      </Card>
    )
  const { matched, mismatches, days, view, failedAccounts, partialAccounts, unsureAccounts, range, ranges, autoAdd, scope, fees } = props
  const period = rangeLabel(range.key)
  return (
    <Card
      span={12}
      id="meta-billing"
      title="ميتا ونوشن"
      help={help}
      meta={`${period} · ${SCOPE_LABEL[scope]} · ${matched} متطابق${fees.ignore ? ` · بتجاهل رسوم لحد ${number.format(fees.limit)} ج.م` : ''}${autoAdd ? ' · الناقص بيتضاف لنوشن لوحده' : ''}`}
      action={<Pill tone={mismatches.length ? 'warn' : 'ok'}>{mismatches.length ? `${mismatches.length} فرق` : 'كله متطابق'}</Pill>}
    >
      <nav className="gz-chips gz-chips--wrap gz-meta-ranges" aria-label="فترة المقارنة">
        {ranges.map((key) => (
          <a key={key} className="gz-chip" href={`?metaRange=${key}#meta-billing`} aria-current={key === range.key || undefined}>
            {key === ranges[0] ? 'الشهر ده' : rangeLabel(key)}
          </a>
        ))}
      </nav>
      <CompareSettings scope={scope} fees={fees} />
      <nav className="gz-seg gz-meta-views" aria-label="طريقة العرض">
        {BILLING_VIEWS.map((key) => (
          <a key={key} href={`?metaRange=${range.key}&metaView=${key}#meta-billing`} aria-current={key === view || undefined}>
            {VIEW_LABEL[key]}
          </a>
        ))}
      </nav>
      {failedAccounts.length > 0 && (
        <p className="gz-alert" data-tone="danger" role="alert">
          <span>
            <b>ميتا رفضت قراية: {failedAccounts.map((account) => account.notionAccount).join('، ')}.</b> راجع إن التوكن ليه صلاحية على الحساب ده.
          </span>
        </p>
      )}
      {partialAccounts.length > 0 && (
        <p className="gz-alert" data-tone="warn" role="status">
          <span>
            <b>سجل {partialAccounts.map((account) => account.notionAccount).join('، ')} أطول من اللي اتقرا.</b> ممكن يطلع صفوف في نوشن على إنها مش في
            ميتا وهي موجودة.
          </span>
        </p>
      )}
      {unsureAccounts.length > 0 && (
        <p className="gz-alert" data-tone="warn" role="status">
          <span>
            <b>ميتا مش بتقول في سجل {unsureAccounts.map((account) => account.notionAccount).join('، ')} الفاتورة اتدفعت بالكارت ولا من الرصيد.</b>{' '}
            عشان كده فواتيره مش داخلة في المقارنة، والشحن بس هو اللي داخل.
          </span>
        </p>
      )}
      {mismatches.length === 0 ? (
        <Empty title="مفيش فروقات بين ميتا ونوشن" />
      ) : (
        <div className="gz-table-wrap">
          <table className="gz-table gz-meta-table">
            <thead>
              <tr>
                <th>النوع</th>
                <th>الحساب</th>
                <th>ميتا</th>
                <th>نوشن</th>
                <th>الفرق</th>
                <th>القرار</th>
              </tr>
            </thead>
            {groupByPeriod(mismatches, days, view).map((group) => (
              <tbody key={group.key}>
                <PeriodHeading group={group} view={view} />
                {group.mismatches.map((mismatch) => (
                  <MismatchRow key={mismatch.key} mismatch={mismatch} range={range.key} />
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}
    </Card>
  )
}
