'use client'

import { createContext, useContext, useState, useTransition, type ReactNode } from 'react'

import { DEFAULT_SPLIT, type CallCenterSplit } from '@/features/payroll/commission'
import { monthName, SPLIT_NAMES } from '@/features/payroll/wording'

import { saveMonthSplit } from '../actions/payroll'

type MonthState = { selected: string; select: (month: string) => void; splits: Record<string, CallCenterSplit> }

const MonthContext = createContext<MonthState | null>(null)

// The month picked at the top of the payroll page is the month the settings card's shared-case choice applies to.
export function PayrollMonthProvider({
  current,
  splits,
  children,
}: {
  current: string
  splits: Record<string, CallCenterSplit>
  children: ReactNode
}) {
  const [selected, select] = useState(current)
  return <MonthContext.Provider value={{ selected, select, splits }}>{children}</MonthContext.Provider>
}

export function useSelectedMonth(fallback: string): [string, (month: string) => void] {
  const state = useContext(MonthContext)
  const [local, setLocal] = useState(fallback)
  return state ? [state.selected, state.select] : [local, setLocal]
}

const OPTIONS: CallCenterSplit[] = ['own', 'each', 'higher']

// «مناصفة» is every month's default; any other pick changes only the month open at the top.
export function MonthSplitField() {
  const state = useContext(MonthContext)
  const month = state?.selected ?? ''
  const saved = state?.splits[month] ?? DEFAULT_SPLIT
  return month ? <MonthSplitChoice key={`${month}-${saved}`} month={month} saved={saved} /> : null
}

function MonthSplitChoice({ month, saved }: { month: string; saved: CallCenterSplit }) {
  const [current, setCurrent] = useState(saved)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const pick = (value: CallCenterSplit) => {
    if (value === current || pending) return
    setCurrent(value)
    setError(null)
    startTransition(async () => {
      const result = await saveMonthSplit({ month, split: value })
      if (!result.ok) {
        setCurrent(saved)
        setError(result.error)
      }
    })
  }

  return (
    <div className="gz-field gz-share-month">
      <span>حساب حالات الشير في {monthName(month)}</span>
      <div className="gz-seg gz-seg--grid" role="group" aria-label={`حساب حالات الشير في ${monthName(month)}`}>
        {OPTIONS.map((option) => (
          <button key={option} type="button" aria-pressed={current === option} aria-busy={pending} onClick={() => pick(option)}>
            {SPLIT_NAMES[option]}
          </button>
        ))}
      </div>
      <p className="gz-share-month__hint">
        {current === DEFAULT_SPLIT
          ? `«${SPLIT_NAMES[DEFAULT_SPLIT]}» هي الافتراضي لكل الشهور. لو اخترت غيرها، بتتغير لشهر ${monthName(month)} بس.`
          : `ده لشهر ${monthName(month)} بس، وباقي الشهور ماشية على «${SPLIT_NAMES[DEFAULT_SPLIT]}».`}
      </p>
      {error && (
        <p className="gz-alert" data-tone="danger" role="status">
          {error}
        </p>
      )}
    </div>
  )
}
