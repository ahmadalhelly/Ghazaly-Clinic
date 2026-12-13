'use client'

import { Fragment, useState, useTransition } from 'react'

import type { CallCenterSplit, Extras } from '@/features/payroll/commission'
import { money, monthName } from '@/features/payroll/wording'

import { announceMonth, saveMonthSplit, savePayslip } from '../actions/payroll'
import type { CaseLine, MonthPayroll } from '../data/payroll'
import { formatDay } from '../labels'
import { Icon } from '../shell/Icon'
import { Card } from '../ui/Card'
import { Kpi } from '../ui/Kpi'
import { Empty, Pill } from '../ui/Status'
import { DuplicateCases } from './DuplicateCases'

type Props = { months: MonthPayroll[]; current: string; general: CallCenterSplit; sharedOn: boolean }

const EXTRAS: { key: keyof Extras; label: string }[] = [
  { key: 'bonus', label: 'مكافأة' },
  { key: 'gift', label: 'هدية' },
  { key: 'eid', label: 'عيدية' },
]

type Status = { tone: 'ok' | 'danger'; text: string } | null

type SplitOption = { value: CallCenterSplit; label: string; note: string }

const FIRST_SPLIT: SplitOption = { value: 'own', label: 'حسب شريحتها', note: 'بتتقسم حسب شريحة كل واحدة' }

const SPLITS: SplitOption[] = [
  FIRST_SPLIT,
  { value: 'each', label: 'حالة لكل واحدة', note: 'بتتحسب كاملة لكل واحدة' },
  { value: 'higher', label: 'شريحة الأعلى', note: 'بتتقسم على شريحة الأعلى' },
  { value: 'lower', label: 'شريحة الأقل', note: 'بتتقسم على شريحة الأقل' },
]

const splitOf = (value: CallCenterSplit) => SPLITS.find((split) => split.value === value) ?? FIRST_SPLIT

// One month's way of splitting the shared cases. The general setting's choice carries a badge, so it is clear
// that any other pick changes this month only.
function MonthSplit({ month, split, general }: { month: string; split: CallCenterSplit; general: CallCenterSplit }) {
  const [current, setCurrent] = useState(split)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const generalLabel = splitOf(general).label

  const pick = (value: CallCenterSplit) => {
    if (value === current || pending) return
    const before = current
    setCurrent(value)
    setError(null)
    startTransition(async () => {
      const result = await saveMonthSplit({ month, split: value })
      if (!result.ok) {
        setCurrent(before)
        setError(result.error)
      }
    })
  }

  return (
    <div className="gz-month-split">
      <div className="gz-seg gz-seg--grid" role="group" aria-label={`حساب الشير في ${monthName(month)}`}>
        {SPLITS.map((option) => (
          <button key={option.value} type="button" aria-pressed={current === option.value} aria-busy={pending} onClick={() => pick(option.value)}>
            {option.label}
            {option.value === general && <small className="gz-seg__badge">العام</small>}
          </button>
        ))}
      </div>
      <p className="gz-month-split__hint">
        {current === general
          ? `الشهر ده ماشي على الاختيار العام «${generalLabel}». لو اخترت غيره، بيتغير للشهر ده بس.`
          : `الشهر ده متغيّر عن الاختيار العام «${generalLabel}»، والتغيير ده للشهر ده بس. لو رجعت للاختيار اللي عليه «العام»، الشهر بيمشي عليه تاني.`}
      </p>
      {error && (
        <p className="gz-alert" data-tone="danger" role="status">
          {error}
        </p>
      )}
    </div>
  )
}

const KIND_LABEL: Record<CaseLine['kind'], string | null> = { own: null, referral: 'ريفيرال', shared: 'شير' }

function CaseList({ cases }: { cases: CaseLine[] }) {
  if (cases.length === 0) return <p className="gz-muted">مفيش حالات اتحسبت.</p>
  return (
    <ol className="gz-case-list">
      {cases.map((line) => (
        <li key={line.id}>
          <span className="gz-grow">{line.patient}</span>
          {KIND_LABEL[line.kind] && <Pill tone="info">{KIND_LABEL[line.kind]}</Pill>}
          {line.date && <small className="gz-num">{formatDay(line.date)}</small>}
        </li>
      ))}
    </ol>
  )
}

function ExtrasRow({ month, member, initial }: { month: string; member: number; initial: Extras }) {
  const [values, setValues] = useState(initial)
  const [status, setStatus] = useState<Status>(null)
  const [pending, startTransition] = useTransition()
  const changed = EXTRAS.some(({ key }) => values[key] !== initial[key])

  const save = () =>
    startTransition(async () => {
      const result = await savePayslip({ month, member, ...values })
      setStatus(result.ok ? { tone: 'ok', text: 'اتحفظ' } : { tone: 'danger', text: result.error })
    })

  return (
    <div className="gz-payroll-extras">
      {EXTRAS.map(({ key, label }) => (
        <label key={key} className="gz-field">
          <span>{label}</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            step={50}
            className="gz-num"
            value={values[key] || ''}
            placeholder="0"
            onChange={(event) => {
              setStatus(null)
              setValues({ ...values, [key]: Math.max(0, Math.round(Number(event.target.value) || 0)) })
            }}
          />
        </label>
      ))}
      <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" disabled={!changed || pending} onClick={save}>
        {pending ? 'جارٍ الحفظ…' : 'احفظ'}
      </button>
      {status && (
        <small className="gz-test" data-tone={status.tone} role="status">
          {status.text}
        </small>
      )}
    </div>
  )
}

export function PayrollBoard({ months, current, general, sharedOn }: Props) {
  const [selected, setSelected] = useState(current)
  const [opened, setOpened] = useState<number | null>(null)
  const [announcement, setAnnouncement] = useState<Status>(null)
  const [announcing, startAnnounce] = useTransition()
  const month = months.find((row) => row.month === selected) ?? months[months.length - 1]
  if (!month) return null
  const leader = month.statements[0]
  const total = month.statements.reduce((sum, row) => sum + row.total, 0)

  const announce = () =>
    startAnnounce(async () => {
      const result = await announceMonth(month.month)
      setAnnouncement(result.ok ? { tone: 'ok', text: result.message ?? 'اتبعت' } : { tone: 'danger', text: result.error })
    })

  return (
    <>
      <div className="gz-chips gz-chips--wrap" role="group" aria-label="الشهر">
        {[...months].reverse().map((row) => (
          <button
            key={row.month}
            type="button"
            className="gz-chip"
            aria-pressed={row.month === month.month}
            onClick={() => {
              setSelected(row.month)
              setAnnouncement(null)
            }}
          >
            {row.month === current ? 'الشهر ده' : monthName(row.month)}
          </button>
        ))}
      </div>

      {month.statements.length === 0 ? (
        <Card>
          <Empty title="لسه مفيش فريق كوميشن">ضيف المودريتورز ومرتباتهم من الإعدادات تحت.</Empty>
        </Card>
      ) : (
        <>
          <div className="gz-kpis">
            <Kpi
              label={month.month === current ? 'بطلة الشهر لحد دلوقتي' : `بطلة ${monthName(month.month)}`}
              value={leader && leader.cases > 0 ? leader.member.name : null}
              text
              note={leader && leader.cases > 0 ? `${leader.cases} حالة · ${money(leader.commission)} كوميشن` : 'مفيش حالات اتقفلت لسه'}
            />
            <Kpi label="حالات الشير" value={String(month.callCenter)} note={sharedOn ? splitOf(month.split).note : 'متوقفة، مش بتتحسب'} />
            <Kpi label="إجمالي المرتبات" value={money(total)} note={`${month.statements.length} في الفريق`} />
          </div>

          {sharedOn && (
            <Card title="حساب حالات الشير" meta={monthName(month.month)}>
              <MonthSplit key={`${month.month}-${month.split}`} month={month.month} split={month.split} general={general} />
            </Card>
          )}

          <Card
            title={`كشف ${monthName(month.month)}`}
            meta="الحالات من خانة «تمت العملية؟» في شيت نوشن، وبتتحدث لوحدها"
            action={
              month.month !== current && (
                <button type="button" className="gz-btn gz-btn--book gz-btn--sm" disabled={announcing} onClick={announce}>
                  <Icon name="bell" />
                  {announcing ? 'بيتبعت…' : month.announced ? 'ابعت الإنجاز تاني' : 'ابعت إنجاز الشهر للفريق'}
                </button>
              )
            }
          >
            {announcement && (
              <p className="gz-alert" data-tone={announcement.tone === 'ok' ? 'ok' : 'danger'} role="status">
                {announcement.text}
              </p>
            )}
            <div className="gz-table-wrap">
              <table className="gz-table">
                <thead>
                  <tr>
                    <th>الاسم</th>
                    <th>حالات</th>
                    <th>الكوميشن</th>
                    <th>الشير</th>
                    <th>الريفيرال</th>
                    <th>المرتب</th>
                    <th>الإضافات</th>
                    <th>الإجمالي</th>
                  </tr>
                </thead>
                <tbody>
                  {month.statements.map((row, rank) => (
                    <Fragment key={row.member.id}>
                      <tr>
                        <td>
                          <button
                            type="button"
                            className="gz-case-toggle"
                            aria-expanded={opened === row.member.id}
                            onClick={() => setOpened(opened === row.member.id ? null : row.member.id)}
                          >
                            <Icon name={opened === row.member.id ? 'up' : 'down'} />
                            {row.member.name}
                          </button>{' '}
                          {rank === 0 && row.cases > 0 && <Pill tone="gold">الأولى</Pill>}
                        </td>
                        <td className="gz-num" data-label="حالات">
                          {row.cases}
                        </td>
                        <td className="gz-num" data-label="الكوميشن">
                          {money(row.commission)}
                        </td>
                        <td className="gz-num" data-label="الشير">
                          {money(row.callCenter)}
                        </td>
                        <td className="gz-num" data-label="الريفيرال">
                          {row.referralCases > 0 ? `${money(row.referral)} (${row.referralCases})` : '—'}
                        </td>
                        <td className="gz-num" data-label="المرتب">
                          {money(row.salary)}
                        </td>
                        <td className="gz-num" data-label="الإضافات">
                          {money(row.extras.bonus + row.extras.gift + row.extras.eid)}
                        </td>
                        <td className="gz-num" data-label="الإجمالي">
                          <b>{money(row.total)}</b>
                        </td>
                      </tr>
                      {opened === row.member.id && (
                        <tr className="gz-case-row">
                          <td colSpan={8}>
                            <CaseList cases={month.cases[row.member.id] ?? []} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            {month.shared.length > 0 && (
              <details className="gz-case-shared">
                <summary>حالات الشير ({month.shared.length})</summary>
                <CaseList cases={month.shared} />
              </details>
            )}
          </Card>

          <DuplicateCases month={month.month} duplicates={month.duplicates} members={month.statements.map((row) => row.member)} />

          <Card title="المكافآت والهدايا والعيديات" meta={monthName(month.month)}>
            <div className="gz-list">
              {month.statements.map((row) => (
                <div key={`${month.month}-${row.member.id}`} className="gz-list-row gz-payroll-row">
                  <b className="gz-grow">{row.member.name}</b>
                  <ExtrasRow month={month.month} member={row.member.id} initial={row.extras} />
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </>
  )
}
