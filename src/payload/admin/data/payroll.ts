import type { Payload, PayloadRequest } from 'payload'

import {
  countCases,
  statements,
  type CallCenterSplit,
  type Extras,
  type Member,
  type PayrollRules,
  type Statement,
} from '@/features/payroll/commission'

import { distinctBookings } from './cases'
import { dataOf, loadMonthsBookings } from './notion'

export type StatementLines = { callCenter: boolean; referral: boolean; bonus: boolean; gift: boolean; eid: boolean }

export type PayrollSetup = {
  rules: PayrollRules
  members: (Member & { whatsapp: string })[]
  lines: StatementLines
  cheers: boolean
}

export type MonthPayroll = { month: string; statements: Statement[]; callCenter: number; announced: boolean }

const SPLITS: CallCenterSplit[] = ['higher', 'lower', 'own', 'each']

type UserRef = number | { id: number; name?: string | null } | null | undefined

const userOf = (ref: UserRef) => (typeof ref === 'object' && ref !== null ? { id: ref.id, name: ref.name ?? '' } : null)

// Read with the server's rights: team members see their own numbers without being able to read the settings.
export async function loadPayrollSetup(payload: Payload): Promise<PayrollSetup> {
  const doc = await payload.findGlobal({ slug: 'payroll', depth: 1, overrideAccess: true })
  const split = SPLITS.find((value) => value === doc.callCenterSplit) ?? 'own'
  const members = (doc.members ?? []).flatMap((row) => {
    const user = userOf(row.user as UserRef)
    if (!user) return []
    return [
      {
        id: user.id,
        name: user.name,
        notionName: row.notionName?.trim() || user.name,
        baseSalary: row.baseSalary ?? 0,
        whatsapp: row.whatsapp?.trim() ?? '',
      },
    ]
  })
  return {
    rules: {
      tiers: (doc.tiers ?? []).map((tier) => ({ from: tier.from, price: tier.price })),
      shared: doc.sharedCases !== false,
      split,
      referralCaseType: doc.referralCaseType?.trim() || null,
      referralPrice: doc.referralPrice ?? 0,
    },
    members,
    lines: {
      callCenter: doc.statement?.callCenter !== false,
      referral: doc.statement?.referral !== false,
      bonus: doc.statement?.bonus !== false,
      gift: doc.statement?.gift !== false,
      eid: doc.statement?.eid !== false,
    },
    cheers: doc.cheers !== false,
  }
}

type MonthExtras = { extras: Map<number, Extras>; announced: boolean }

export async function loadExtras(payload: Payload, months: string[]): Promise<Map<string, MonthExtras>> {
  const { docs } = await payload.find({
    collection: 'payslips',
    where: { month: { in: months } },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  })
  const byMonth = new Map<string, MonthExtras>()
  for (const doc of docs) {
    const member = typeof doc.member === 'object' ? doc.member.id : doc.member
    const entry = byMonth.get(doc.month) ?? { extras: new Map(), announced: false }
    entry.extras.set(member, { bonus: doc.bonus ?? 0, gift: doc.gift ?? 0, eid: doc.eid ?? 0 })
    entry.announced ||= Boolean(doc.announcedAt)
    byMonth.set(doc.month, entry)
  }
  return byMonth
}

export async function loadPayrollMonths(req: Pick<PayloadRequest, 'payload'>, setup: PayrollSetup, months: string[]): Promise<MonthPayroll[] | null> {
  const [loaded, extras] = await Promise.all([loadMonthsBookings(req, months), loadExtras(req.payload, months)])
  const sheets = dataOf(loaded)
  if (!sheets) return null
  return months.map((month) => {
    const bookings = sheets.find((sheet) => sheet.month === month)?.bookings ?? []
    const cases = countCases(distinctBookings(bookings), setup.members, setup.rules.referralCaseType)
    const saved = extras.get(month)
    return {
      month,
      statements: statements(cases, setup.members, setup.rules, saved?.extras ?? new Map()),
      callCenter: cases.callCenter,
      announced: saved?.announced ?? false,
    }
  })
}
