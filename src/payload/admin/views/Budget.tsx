import type { AdminViewServerProps } from 'payload'

import { billingRanges } from '@/domain/ad-billing'
import { compareWithMeta, loadMetaSetup } from '@/features/finance/meta-billing'
import { toCairoDate } from '@/lib/dates'
import { logger } from '@/lib/logger'
import { getExpenses, getFunding, getLedgerChoices } from '@/lib/notion/queries'

import { can, isOwnerUser } from '../../access/permissions'
import { BudgetBoard } from '../components/BudgetBoard'
import { FinanceLedger } from '../components/FinanceLedger'
import { MetaBillingCard, type MetaBillingState } from '../components/MetaBillingCard'
import { mergeCases } from '../data/cases'
import { dataOf, fromNotion, loadMonthsBookings } from '../data/notion'
import { countSources, tally } from '../data/performance'
import { monthsEnding, parsePeriod, WINDOW_MONTHS } from '../data/report-range'
import { Intro } from '../ui/Intro'
import { Empty } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'
import { loadTargets, TargetsCard } from './report-parts'

export async function BudgetView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'finance')) return <Denied {...props} title="التقارير المالية" />

  const admin = req.payload.config.routes.admin
  const today = toCairoDate(new Date())
  const current = today.slice(0, 7)
  const window = monthsEnding(current, WINDOW_MONTHS)
  const owner = isOwnerUser(req.user)
  const [loaded, sheetsLoaded, targets, meta] = await Promise.all([
    fromNotion('finance', async () => {
      const [expenses, funding, choices] = await Promise.all([getExpenses(), getFunding(), owner ? getLedgerChoices() : null])
      return { expenses, funding, choices }
    }),
    loadMonthsBookings(req, window),
    loadTargets(req),
    owner ? metaBilling(req.payload, `${admin}/integrations`, props.searchParams?.metaRange) : null,
  ])
  const finance = dataOf(loaded)
  const booked = dataOf(sheetsLoaded)
  const sheets = booked && mergeCases(booked)

  const intro = (
    <Intro
      title="التقارير المالية"
      help="من دفتر المصروفات والإيرادات في نوشن بالجنيه المصري، والمبالغ المدفوعة بالدولار تظهر بجانبها دون تحويل. الحجوزات من جداول الحجوزات الشهرية."
      source={finance ? 'دفتر المالية في نوشن' : loaded.state === 'error' ? 'تعذّر الاتصال بنوشن' : 'في انتظار ربط نوشن'}
    />
  )

  if (!finance) {
    return (
      <AdminPage {...props}>
        {intro}
        <Empty title="لا تتوفر بيانات مالية حاليًا">
          {can(req.user, 'integrations') && (
            <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/integrations`}>
              ربط نوشن
            </a>
          )}
        </Empty>
      </AdminPage>
    )
  }

  const inWindow = new Set(window)
  return (
    <AdminPage {...props}>
      {intro}
      <BudgetBoard
        expenses={finance.expenses
          .filter((row) => inWindow.has(row.month))
          .map(({ month, category, amount, isPaid }) => ({ month, category, amount, isPaid }))}
        funding={finance.funding.filter((row) => inWindow.has(row.month)).map(({ month, amount }) => ({ month, amount }))}
        bookings={
          sheets?.map((sheet) => ({ month: sheet.month, tally: tally(sheet.bookings, today), sources: countSources(sheet.bookings) })) ?? null
        }
        window={window}
        current={current}
        initial={parsePeriod(props.searchParams ?? {}, window)}
        monthlyBudget={targets.monthlyBudget ?? null}
        aside={
          <TargetsCard req={req} targets={targets} fields={[{ path: 'monthlyBudget', label: 'الميزانية الشهرية', unit: ' ج.م', max: 100000000 }]} />
        }
      />
      {finance.choices && (
        <FinanceLedger
          expenses={finance.expenses.filter((row) => inWindow.has(row.month))}
          funding={finance.funding.filter((row) => inWindow.has(row.month))}
          choices={finance.choices}
          months={window}
          current={current}
          today={today}
        />
      )}
      {meta && <MetaBillingCard {...meta} />}
    </AdminPage>
  )
}

async function metaBilling(payload: Parameters<typeof loadMetaSetup>[0], settingsHref: string, rangeParam: unknown): Promise<MetaBillingState> {
  const rangeKey = typeof rangeParam === 'string' ? rangeParam : null
  try {
    const setup = await loadMetaSetup(payload)
    if (!setup) return { state: 'notLinked', settingsHref }
    return { state: 'ready', ...(await compareWithMeta(setup, rangeKey)), autoAdd: setup.autoAdd, ranges: billingRanges(toCairoDate(new Date())) }
  } catch (error) {
    logger.warn('meta billing comparison failed', { error: String(error) })
    return { state: 'failed' }
  }
}
