import type { PayloadRequest } from 'payload'
import { cache } from 'react'

import type { Booking } from '@/domain/booking'
import { countCases, statements, type Statement } from '@/features/payroll/commission'
import { monthName, money, morningWords, stripText, visibleLines } from '@/features/payroll/wording'

import { Celebration, ClapButton } from '../../components/Celebration'
import { loadExtras, loadPayrollMonths, loadPayrollSetup, type PayrollSetup } from '../../data/payroll'
import { shiftMonth } from '../../data/report-range'
import { Icon } from '../../shell/Icon'
import { Card } from '../../ui/Card'

type Standings = { setup: PayrollSetup; ranked: Statement[] }

const standingsOf = cache(async (req: PayloadRequest, bookings: Booking[], month: string): Promise<Standings | null> => {
  const setup = await loadPayrollSetup(req.payload)
  if (setup.members.length === 0) return null
  const extras = await loadExtras(req.payload, [month])
  const cases = countCases(bookings, setup.members, setup.rules.referralCaseType)
  return { setup, ranked: statements(cases, setup.members, setup.rules, extras.get(month)?.extras ?? new Map()) }
})

const isMember = (standings: Standings, id: unknown) => standings.setup.members.some((member) => member.id === id)

type Props = { req: PayloadRequest; bookings: Booking[]; today: string }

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

export async function HonorBoard({ req, bookings, today }: Props) {
  const standings = await standingsOf(req, bookings, today.slice(0, 7))
  if (!standings?.setup.cheers) return null
  const top = standings.ranked[0]?.cases ?? 0
  return (
    <Card title="لوحة الشرف" meta="حالات الشهر ده من شيت نوشن" span={6}>
      <div className="gz-honor">
        {standings.ranked.map((row, rank) => (
          <div key={row.member.id} className="gz-honor__row">
            <span className="gz-honor__rank gz-num">{rank + 1}</span>
            <div className="gz-grow">
              <b>{row.member.name}</b> <small className="gz-muted gz-num">{row.cases} حالة</small>
              <div className="gz-honor__bar" style={{ inlineSize: `${top ? Math.max(4, (row.cases / top) * 100) : 4}%` }} />
            </div>
            {rank === 0 && row.cases > 0 && <ClapButton name={row.member.name} />}
          </div>
        ))}
      </div>
    </Card>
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
    ],
  }
}
