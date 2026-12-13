import type { Payload, PayloadRequest } from 'payload'

import type { Booking } from '@/domain/booking'

import {
  countCases,
  monthRules,
  statements,
  type CallCenterSplit,
  type Extras,
  type Member,
  type PayrollRules,
  type Statement,
  type CaseKind,
  type CountedCase,
} from '@/features/payroll/commission'

import { dataOf, loadMonthsBookings } from './notion'
import { loadCaseDecisions, resolveDuplicates, type CaseDecision, type Duplicate } from './payroll-cases'

export type StatementLines = { callCenter: boolean; referral: boolean; bonus: boolean; gift: boolean; eid: boolean }

export type PayrollSetup = {
  rules: PayrollRules
  members: (Member & { whatsapp: string })[]
  lines: StatementLines
  cheers: boolean
}

export type CaseLine = { id: string; patient: string; date: string | null; kind: CaseKind }

export type MonthPayroll = {
  month: string
  statements: Statement[]
  callCenter: number
  announced: boolean
  cases: Record<number, CaseLine[]>
  shared: CaseLine[]
  duplicates: Duplicate[]
  // How this month splits the shared cases, and whether the month picked it or follows the general setting.
  split: CallCenterSplit
  splitOwn: boolean
}

const lineOf = ({ booking, kind }: CountedCase): CaseLine => ({ id: booking.notionPageId, patient: booking.name, date: booking.date, kind })

export function monthCases(bookings: Booking[], setup: PayrollSetup, decisions: Map<string, CaseDecision>) {
  const resolved = resolveDuplicates(bookings, setup.members, decisions)
  return { ...countCases(resolved.bookings, setup.members, setup.rules.referralCaseType), duplicates: resolved.duplicates }
}

const SPLITS: CallCenterSplit[] = ['higher', 'lower', 'own', 'each']

const splitOf = (value: unknown): CallCenterSplit | null => SPLITS.find((split) => split === value) ?? null

type UserRef = number | { id: number; name?: string | null } | null | undefined

const userOf = (ref: UserRef) => (typeof ref === 'object' && ref !== null ? { id: ref.id, name: ref.name ?? '' } : null)

// Read with the server's rights: team members see their own numbers without being able to read the settings.
export async function loadPayrollSetup(payload: Payload): Promise<PayrollSetup> {
  const doc = await payload.findGlobal({ slug: 'payroll', depth: 1, overrideAccess: true })
  const split = splitOf(doc.callCenterSplit) ?? 'own'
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

export { monthRules }

export async function loadMonthSplits(payload: Payload, months: string[]): Promise<Map<string, CallCenterSplit>> {
  const { docs } = await payload.find({
    collection: 'payroll-months',
    where: { month: { in: months } },
    limit: months.length,
    depth: 0,
    overrideAccess: true,
  })
  const byMonth = new Map<string, CallCenterSplit>()
  for (const doc of docs) {
    const split = splitOf(doc.callCenterSplit)
    if (split) byMonth.set(doc.month, split)
  }
  return byMonth
}

export async function loadPayrollMonths(req: Pick<PayloadRequest, 'payload'>, setup: PayrollSetup, months: string[]): Promise<MonthPayroll[] | null> {
  const [loaded, extras, decisions, splits] = await Promise.all([
    loadMonthsBookings(req, months),
    loadExtras(req.payload, months),
    loadCaseDecisions(req.payload, months),
    loadMonthSplits(req.payload, months),
  ])
  const sheets = dataOf(loaded)
  if (!sheets) return null
  return months.map((month) => {
    const bookings = sheets.find((sheet) => sheet.month === month)?.bookings ?? []
    const cases = monthCases(bookings, setup, decisions)
    const saved = extras.get(month)
    const lines = new Map<number, CaseLine[]>(setup.members.map((member) => [member.id, []]))
    for (const counted of cases.counted) if (counted.member !== null) lines.get(counted.member)?.push(lineOf(counted))
    const own = splits.get(month)
    const rules = monthRules(setup.rules, own)
    return {
      month,
      statements: statements(cases, setup.members, rules, saved?.extras ?? new Map()),
      callCenter: cases.callCenter,
      announced: saved?.announced ?? false,
      cases: Object.fromEntries(lines),
      shared: cases.counted.filter((counted) => counted.kind === 'shared').map(lineOf),
      duplicates: cases.duplicates,
      split: rules.split,
      splitOwn: own !== undefined,
    }
  })
}
