'use client'

import { useActionState } from 'react'

import type { BillingMismatch, BillingRange, LinkedAdAccount } from '@/domain/ad-billing'
import { amountIn } from '@/domain/ad-billing'

import { resolveMetaMismatch, type LedgerFormState } from '../actions/finance'
import { Card } from '../ui/Card'
import { Empty, Pill } from '../ui/Status'

export type MetaBillingState =
  | { state: 'notLinked'; settingsHref: string }
  | { state: 'failed' }
  | {
      state: 'ready'
      matched: number
      mismatches: BillingMismatch[]
      failedAccounts: LinkedAdAccount[]
      partialAccounts: LinkedAdAccount[]
      range: BillingRange
      ranges: string[]
      autoAdd: boolean
    }

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
const money = (amount: number, currency: string) =>
  currency === 'EGP' ? `${number.format(amount)} ج.م` : `${number.format(amount)} ${currency === 'USD' ? '$' : currency}`

function describe(mismatch: BillingMismatch): { title: string; detail: string } {
  if (mismatch.kind === 'metaOnly')
    return {
      title: `${mismatch.event.kind === 'funding' ? 'شحن رصيد' : 'فاتورة'} في ميتا ومش في نوشن`,
      detail: `${mismatch.notionAccount} · ${mismatch.event.date} · ${money(mismatch.event.amount, mismatch.event.currency)}`,
    }
  if (mismatch.kind === 'amount')
    return {
      title: 'المبلغ مختلف',
      detail: `${mismatch.notionAccount} · ميتا ${money(mismatch.event.amount, mismatch.event.currency)} يوم ${mismatch.event.date}، نوشن ${money(amountIn(mismatch.row, mismatch.event.currency), mismatch.event.currency)} يوم ${mismatch.row.date}`,
    }
  const { egp, usd } = mismatch.row
  return {
    title: 'في نوشن ومش في ميتا',
    detail: `${mismatch.notionAccount} · ${mismatch.row.date} · ${[egp ? money(egp, 'EGP') : '', usd ? money(usd, 'USD') : ''].filter(Boolean).join(' + ')}`,
  }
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

function MismatchRow({ mismatch, range }: { mismatch: BillingMismatch; range: string }) {
  const [state, action, pending] = useActionState<LedgerFormState, FormData>(resolveMetaMismatch, null)
  const { title, detail } = describe(mismatch)
  return (
    <form className="gz-list-row" action={action} aria-busy={pending || undefined}>
      <input type="hidden" name="key" value={mismatch.key} />
      <input type="hidden" name="range" value={range} />
      <span className="gz-grow">
        <b>{title}</b>
        <small>{state?.error ?? detail}</small>
      </span>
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
    </form>
  )
}

export function MetaBillingCard(props: MetaBillingState) {
  const help =
    'بيقارن الشحن والفواتير في الحسابات الإعلانية المربوطة بصفوف فيسبوك وإنستجرام في شيت المصروفات، آخر 60 يوم أو سنة كاملة تختارها. أي قرار هنا بيتكتب في ملاحظات الصف في نوشن.'
  if (props.state === 'notLinked')
    return (
      <Card span={12} id="meta-billing" title="ميتا ونوشن" help={help}>
        <Empty title="الحساب الإعلاني لسه مش مربوط">
          <a className="gz-btn gz-btn--ghost gz-btn--sm" href={props.settingsHref}>
            اربطه من التكاملات
          </a>
        </Empty>
      </Card>
    )
  if (props.state === 'failed')
    return (
      <Card span={12} id="meta-billing" title="ميتا ونوشن" help={help}>
        <Empty title="تعذّر المقارنة دلوقتي، جرّب تاني بعد شوية" />
      </Card>
    )
  const { matched, mismatches, failedAccounts, partialAccounts, range, ranges, autoAdd } = props
  const period = range.key === 'recent' ? `من ${range.since}` : `سنة ${range.key}`
  return (
    <Card
      span={12}
      id="meta-billing"
      title="ميتا ونوشن"
      help={help}
      meta={`${period} · ${matched} متطابق${autoAdd ? ' · الناقص بيتضاف لنوشن لوحده' : ''}`}
      action={<Pill tone={mismatches.length ? 'warn' : 'ok'}>{mismatches.length ? `${mismatches.length} فرق` : 'كله متطابق'}</Pill>}
    >
      <nav className="gz-chips gz-meta-ranges" aria-label="فترة المقارنة">
        {ranges.map((key) => (
          <a key={key} className="gz-chip" href={`?metaRange=${key}#meta-billing`} aria-current={key === range.key || undefined}>
            {key === 'recent' ? 'آخر 60 يوم' : `سنة ${key}`}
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
      {mismatches.length === 0 ? (
        <Empty title="مفيش فروقات بين ميتا ونوشن" />
      ) : (
        <div className="gz-list">
          {mismatches.map((mismatch) => (
            <MismatchRow key={mismatch.key} mismatch={mismatch} range={range.key} />
          ))}
        </div>
      )}
    </Card>
  )
}
