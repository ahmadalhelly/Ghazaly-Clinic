'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'

import type { Booking } from '@/domain/booking'

import { applyRules, encodeRule, FILTER_OPERATORS, type FilterField, type FilterMatch, type FilterRule } from '../booking-filters'
import { Icon } from '../shell/Icon'
import { Titled } from '../ui/Help'
import { matchesClient } from '../text-search'
import { ClientSearch } from './ClientSearch'
import { Empty } from '../ui/Status'
import { Select } from '../ui/Select'
import { DateField } from './DateField'

type Quick = { key: string; label: string }

type Props = {
  bookings: Booking[]
  cells: Record<string, ReactNode>
  heads: { key: string; label: string }[]
  fields: FilterField[]
  quick: Quick[]
  monthTitle: string
  monthIds: string[]
  periods: BookingPeriod[]
  initial: { period: PeriodKey; quick: string | null; rules: FilterRule[]; match: FilterMatch; search: string }
}

export type PeriodKey = 'prev' | 'week' | 'next' | 'month'
export type BookingPeriod = { key: Exclude<PeriodKey, 'month'>; button: string; title: string; meta: string; from: string; to: string }

type Address = { period: PeriodKey; search: string; quick: string | null; rules: FilterRule[]; match: FilterMatch }

function quickMatch(key: string, booking: Booking): boolean {
  if (key === 'attended') return booking.attendance === 'attended'
  if (key === 'noShow') return booking.attendance === 'noShow'
  return booking.status === key
}

// The address bar keeps the filter so a refresh or a shared link shows the same list, without reloading the page.
function syncAddress({ period, search, quick, rules, match }: Address) {
  const url = new URL(window.location.href)
  url.searchParams.delete('show')
  url.searchParams.delete('q')
  url.searchParams.delete('status')
  url.searchParams.delete('f')
  url.searchParams.delete('match')
  if (period !== 'week') url.searchParams.set('show', period === 'month' ? 'all' : period)
  if (search.trim()) url.searchParams.set('q', search.trim())
  if (quick) url.searchParams.set('status', quick)
  for (const rule of rules) url.searchParams.append('f', encodeRule(rule))
  if (match === 'any' && rules.length > 1) url.searchParams.set('match', 'any')
  window.history.replaceState(window.history.state, '', url)
}

function RuleRow({
  rule,
  fields,
  onChange,
  onRemove,
}: {
  rule: FilterRule
  fields: FilterField[]
  onChange: (rule: FilterRule) => void
  onRemove: () => void
}) {
  const field = fields.find((item) => item.key === rule.field) ?? fields[0]
  if (!field) return null
  const operators = FILTER_OPERATORS[field.kind]
  const operator = operators.find((item) => item.value === rule.op) ?? operators[0]

  return (
    <div className="gz-rule">
      <Select
        aria-label="العمود"
        value={field.key}
        options={fields.map((item) => ({ value: item.key, label: item.label }))}
        onChange={(value) => {
          const next = fields.find((item) => item.key === value)
          if (next) onChange({ field: next.key, op: FILTER_OPERATORS[next.kind][0]?.value ?? '', value: '' })
        }}
      />
      <Select
        aria-label="الشرط"
        value={operator?.value}
        options={operators}
        onChange={(value) => onChange({ ...rule, field: field.key, op: value })}
      />
      {operator?.needsValue &&
        (field.kind === 'choice' ? (
          <Select
            aria-label="القيمة"
            placeholder="اختر…"
            value={rule.value}
            options={field.options ?? []}
            onChange={(value) => onChange({ ...rule, field: field.key, op: operator.value, value })}
          />
        ) : field.kind === 'date' ? (
          <DateField
            aria-label="القيمة"
            value={rule.value}
            onChange={(value) => onChange({ ...rule, field: field.key, op: operator.value, value })}
          />
        ) : (
          <input
            aria-label="القيمة"
            type={field.kind === 'number' ? 'number' : 'search'}
            dir={field.kind === 'text' ? undefined : 'ltr'}
            value={rule.value}
            maxLength={120}
            placeholder="القيمة"
            onChange={(event) => onChange({ ...rule, field: field.key, op: operator.value, value: event.target.value })}
          />
        ))}
      <button type="button" className="gz-icon-btn gz-icon-btn--sm" aria-label="شيل الشرط" onClick={onRemove}>
        <Icon name="x" />
      </button>
    </div>
  )
}

export function BookingTable({ bookings, cells, heads, fields, quick, monthTitle, monthIds, periods, initial }: Props) {
  const [periodKey, setPeriodKey] = useState<PeriodKey>(periods.length > 0 ? initial.period : 'month')
  const period = periods.find((item) => item.key === periodKey) ?? null
  const inMonth = useMemo(() => new Set(monthIds), [monthIds])
  const [chip, setChip] = useState(initial.quick)
  const [rules, setRules] = useState<FilterRule[]>(initial.rules)
  const [match, setMatch] = useState<FilterMatch>(initial.match)
  const [open, setOpen] = useState(initial.rules.length > 0)
  const [search, setSearch] = useState(initial.search)

  const ready = useMemo(
    () =>
      rules.filter(
        (rule) =>
          !FILTER_OPERATORS[fields.find((item) => item.key === rule.field)?.kind ?? 'text'].find((item) => item.value === rule.op)?.needsValue ||
          rule.value.trim() !== '',
      ),
    [rules, fields],
  )
  const filtered = useMemo(
    () =>
      applyRules(bookings, ready, match).filter(
        (booking) =>
          matchesClient(search, booking.name, booking.phone) &&
          (period
            ? booking.date
              ? booking.date >= period.from && booking.date <= period.to
              : period.key === 'week' && inMonth.has(booking.notionPageId)
            : inMonth.has(booking.notionPageId)),
      ),
    [bookings, ready, match, search, period, inMonth],
  )
  const visible = chip ? filtered.filter((booking) => quickMatch(chip, booking)) : filtered

  useEffect(
    () => syncAddress({ period: periods.length > 0 ? periodKey : 'week', search, quick: chip, rules: ready, match }),
    [periods, periodKey, search, chip, ready, match],
  )

  const addRule = () => {
    const first = fields[0]
    if (!first) return
    setRules([...rules, { field: first.key, op: FILTER_OPERATORS[first.kind][0]?.value ?? '', value: '' }])
    setOpen(true)
  }

  return (
    <div className="gz-booking-table">
      <header className="gz-card-head gz-card-head--start">
        <div>
          <h2>
            <Titled help="اضغط على اسم المريض لعرض تفاصيل الحجز كاملة.">{period?.title ?? monthTitle}</Titled>
          </h2>
          <p>{period?.meta ?? 'الشهر كاملًا'}</p>
        </div>
        {periods.length > 0 && (
          <div className="gz-seg gz-seg--scroll" role="group" aria-label="الفترة">
            {periods.map((item) => (
              <button key={item.key} type="button" aria-pressed={periodKey === item.key} onClick={() => setPeriodKey(item.key)}>
                {item.button}
              </button>
            ))}
            <button type="button" aria-pressed={periodKey === 'month'} onClick={() => setPeriodKey('month')}>
              كل الشهر
            </button>
          </div>
        )}
      </header>
      <ClientSearch value={search} onChange={setSearch} />
      <nav className="gz-chips" aria-label="فلترة سريعة">
        <button type="button" className="gz-chip" aria-current={chip === null || undefined} onClick={() => setChip(null)}>
          الكل <span className="gz-n gz-num">{filtered.length}</span>
        </button>
        {quick.map((item) => (
          <button
            key={item.key}
            type="button"
            className="gz-chip"
            aria-current={chip === item.key || undefined}
            onClick={() => setChip(chip === item.key ? null : item.key)}
          >
            {item.label} <span className="gz-n gz-num">{filtered.filter((booking) => quickMatch(item.key, booking)).length}</span>
          </button>
        ))}
        <button type="button" className="gz-chip" aria-expanded={open} onClick={() => (rules.length === 0 ? addRule() : setOpen(!open))}>
          <Icon name="search" />
          فلتر{ready.length > 0 ? ` (${ready.length})` : ''}
        </button>
      </nav>

      {open && (
        <div className="gz-rules">
          {rules.length > 1 && (
            <div className="gz-seg" role="group" aria-label="طريقة الجمع بين الشروط">
              <button type="button" aria-pressed={match === 'all'} onClick={() => setMatch('all')}>
                كل الشروط
              </button>
              <button type="button" aria-pressed={match === 'any'} onClick={() => setMatch('any')}>
                أي شرط
              </button>
            </div>
          )}
          {rules.map((rule, index) => (
            <RuleRow
              key={index}
              rule={rule}
              fields={fields}
              onChange={(next) => setRules(rules.map((item, at) => (at === index ? next : item)))}
              onRemove={() => setRules(rules.filter((_, at) => at !== index))}
            />
          ))}
          <div className="gz-actions">
            <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={addRule}>
              <Icon name="plus" />
              شرط جديد
            </button>
            {rules.length > 0 && (
              <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={() => setRules([])}>
                مسح الشروط
              </button>
            )}
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <Empty title="لا توجد حجوزات تطابق الفلتر" />
      ) : (
        <div className="gz-table-wrap gz-table-wrap--scroll">
          <table className="gz-table gz-table--scroll">
            <thead>
              <tr>
                {heads.map((head) => (
                  <th key={head.key}>{head.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((booking) => (
                <tr key={booking.notionPageId}>{cells[booking.notionPageId]}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
