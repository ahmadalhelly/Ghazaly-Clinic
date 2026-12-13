import type { PayloadRequest } from 'payload'
import { cache } from 'react'

import type { Booking } from '@/domain/booking'
import { nextTier, priceOfCase, statements, type PayrollRules, type Statement } from '@/features/payroll/commission'
import { monthName, money, morningWords, shareMethodLine, stripText, visibleLines } from '@/features/payroll/wording'

import { Celebration, ClapButton } from '../../components/Celebration'
import { dataOf, loadMonthsBookings } from '../../data/notion'
import { loadExtras, loadMonthSplits, loadPayrollMonths, loadPayrollSetup, monthCases, monthRules, type PayrollSetup } from '../../data/payroll'
import { loadCaseDecisions } from '../../data/payroll-cases'
import { shiftMonth } from '../../data/report-range'
import { Icon } from '../../shell/Icon'
import { Card } from '../../ui/Card'
import { FitText } from '../../ui/FitText'
import { HonorCard } from './HonorCard'

type Standings = { setup: PayrollSetup; rules: PayrollRules; ranked: Statement[] }

// Staff without the bookings permission still see the board, so the month is read with the server's rights here.
const standingsOf = cache(async (req: PayloadRequest, given: Booking[] | null, month: string): Promise<Standings | null> => {
  const setup = await loadPayrollSetup(req.payload)
  if (setup.members.length === 0) return null
  const bookings = given ?? dataOf(await loadMonthsBookings(req, [month]))?.[0]?.bookings
  if (!bookings) return null
  const [extras, decisions, splits] = await Promise.all([
    loadExtras(req.payload, [month]),
    loadCaseDecisions(req.payload, [month]),
    loadMonthSplits(req.payload, [month]),
  ])
  const cases = monthCases(bookings, setup, decisions)
  const rules = monthRules(setup.rules, splits.get(month))
  return { setup, rules, ranked: statements(cases, setup.members, rules, extras.get(month)?.extras ?? new Map()) }
})

const isMember = (standings: Standings, id: unknown) => standings.setup.members.some((member) => member.id === id)

type Props = { req: PayloadRequest; bookings: Booking[] | null; today: string }

export async function CheerStrip({ req, bookings, today }: Props) {
  const standings = await standingsOf(req, bookings, today.slice(0, 7))
  if (!standings?.setup.cheers || !isMember(standings, req.user?.id)) return null
  return (
    <p className="gz-cheer-strip" role="status">
      <Icon name="spark" />
      <span>{stripText(standings.ranked, Number(req.user?.id), standings.setup.rules.tiers)}</span>
    </p>
  )
}

function tierNote(cases: number, standings: Standings): string {
  const { tiers } = standings.setup.rules
  const price = priceOfCase(cases, tiers)
  const ahead = nextTier(cases, tiers)
  const now = price > 0 ? `في شريحة ${money(price)}` : 'لسه ما دخلتش شريحة'
  return ahead ? `${now} · فاضلها ${ahead.cases} للشريحة الجاية` : `${now} · أعلى شريحة`
}

// Members race each other, so they always see everyone's cases and tiers; the rest of the team gets a board they can close.
export async function HonorBoard({ req, bookings, today }: Props) {
  const month = today.slice(0, 7)
  const standings = await standingsOf(req, bookings, month)
  if (!standings?.setup.cheers) return null
  const member = isMember(standings, req.user?.id)
  const top = standings.ranked[0]?.cases ?? 0
  const rows = (
    <div className="gz-honor">
      {standings.ranked.map((row, rank) => (
        <div key={row.member.id} className="gz-honor__row" data-self={row.member.id === req.user?.id || undefined}>
          <span className="gz-honor__rank gz-num">{rank + 1}</span>
          <div className="gz-grow">
            <div className="gz-honor__head">
              <b>
                <FitText text={row.member.name} firstWordFallback />
              </b>
              <small className="gz-muted gz-num">{row.cases} حالة</small>
            </div>
            <div className="gz-honor__bar" style={{ inlineSize: `${top ? Math.max(4, (row.cases / top) * 100) : 4}%` }} />
            {member && <small className="gz-muted gz-honor__tier">{tierNote(row.cases, standings)}</small>}
          </div>
          {rank === 0 && row.cases > 0 && <ClapButton name={row.member.name} />}
        </div>
      ))}
    </div>
  )
  if (member) {
    return (
      <Card title={`سباق ${monthName(month)}`} meta="حالات الفريق والشرايح، بتتحدث كل ما حالة تتقفل في نوشن" span={6}>
        {rows}
      </Card>
    )
  }
  return (
    <HonorCard day={today} meta="حالات الشهر ده من شيت نوشن">
      {rows}
    </HonorCard>
  )
}

// Money stays private: each member sees only their own lines, built on the server for that member alone.
export async function MyEarnings({ req, bookings, today }: Props) {
  const standings = await standingsOf(req, bookings, today.slice(0, 7))
  if (!standings) return null
  const own = standings.ranked.find((row) => row.member.id === req.user?.id)
  if (!own) return null
  const { setup } = standings
  const lastMonth = shiftMonth(today.slice(0, 7), -1)
  const achievement = setup.cheers ? await announcedMonth(req, setup, lastMonth, own.member.id) : null

  return (
    <>
      <Card title="أرقامك الشهر ده" meta="بتتحدث كل ما حالة تتقفل في نوشن" span={6}>
        <div className="gz-statement">
          {visibleLines(own, setup.lines).map((line) => (
            <div key={line.label} className="gz-list-row">
              <span className="gz-grow">{line.label}</span>
              <span className="gz-num">{money(line.value)}</span>
            </div>
          ))}
          <div className="gz-list-row gz-statement__total">
            <b className="gz-grow">الإجمالي لحد دلوقتي</b>
            <b className="gz-num">{money(own.total)}</b>
          </div>
          {setup.rules.shared && <p className="gz-statement__note">{shareMethodLine(standings.rules.split)}</p>}
        </div>
      </Card>
      {setup.cheers && <Celebration day={today} words={morningWords(today, own.member.id)} achievement={achievement} />}
    </>
  )
}

async function announcedMonth(req: PayloadRequest, setup: PayrollSetup, month: string, member: number) {
  const { docs } = await req.payload.find({
    collection: 'payslips',
    where: { month: { equals: month }, member: { equals: member }, announcedAt: { exists: true } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    select: { month: true },
  })
  if (docs.length === 0) return null
  const [result] = (await loadPayrollMonths(req, setup, [month])) ?? []
  const rank = result?.statements.findIndex((row) => row.member.id === member) ?? -1
  const own = result?.statements[rank]
  if (!own) return null
  const leader = rank === 0 && own.cases > 0
  return {
    month,
    title: leader ? `عاااش! إنتي بطلة ${monthName(month)}` : `برافو! إنجازك في ${monthName(month)}`,
    lines: [
      `${own.cases} حالة`,
      ...visibleLines(own, setup.lines).map((line) => `${line.label}: ${money(line.value)}`),
      `الإجمالي: ${money(own.total)}`,
      ...(setup.rules.shared && result ? [shareMethodLine(result.split)] : []),
    ],
  }
}
