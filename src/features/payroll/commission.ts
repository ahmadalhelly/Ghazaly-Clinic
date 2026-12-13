import { caseOwner, type Booking } from '@/domain/booking'

export type Tier = { from: number; price: number }

export type CallCenterSplit = 'higher' | 'lower' | 'own' | 'each'

// Every month splits the shared cases in half unless that month picks another way.
export const DEFAULT_SPLIT: CallCenterSplit = 'own'

export type PayrollRules = {
  tiers: Tier[]
  shared: boolean
  split: CallCenterSplit
  referralCaseType: string | null
  referralPrice: number
}

export type Member = { id: number; name: string; notionName: string; baseSalary: number }

export type Extras = { bonus: number; gift: number; eid: number }

export type CaseCounts = { own: number; referral: number }

export type Statement = {
  member: Member
  cases: number
  referralCases: number
  commission: number
  callCenter: number
  referral: number
  salary: number
  extras: Extras
  total: number
}

export const NO_EXTRAS: Extras = { bonus: 0, gift: 0, eid: 0 }

const nameKey = (name: string) => name.trim().toLocaleLowerCase('ar')

function sortedTiers(tiers: Tier[]): Tier[] {
  return [...tiers].filter((tier) => tier.from >= 1 && tier.price >= 0).sort((a, b) => a.from - b.from)
}

export function priceOfCase(position: number, tiers: Tier[]): number {
  let price = 0
  for (const tier of sortedTiers(tiers)) if (position >= tier.from) price = tier.price
  return price
}

// Progressive: the 4th case is paid at the 4–6 price even if the 1st was paid at the 1–3 price.
export function tierCommission(count: number, tiers: Tier[]): number {
  let sum = 0
  for (let position = 1; position <= count; position += 1) sum += priceOfCase(position, tiers)
  return sum
}

const valueOnTop = (base: number, extra: number, tiers: Tier[]) => tierCommission(base + extra, tiers) - tierCommission(base, tiers)

// Shared cases belong to the whole team: either each member is paid for all of them on top of her own count,
// or their value is split equally.
export function callCenterShares(owns: number[], callCenter: number, rules: Pick<PayrollRules, 'tiers' | 'split' | 'shared'>): number[] {
  if (!rules.shared || owns.length === 0 || callCenter === 0) return owns.map(() => 0)
  if (rules.split === 'each') return owns.map((own) => valueOnTop(own, callCenter, rules.tiers))
  const people = owns.length
  if (rules.split === 'own') return owns.map((own) => valueOnTop(own, callCenter, rules.tiers) / people)
  const base = rules.split === 'higher' ? Math.max(...owns) : Math.min(...owns)
  const share = valueOnTop(base, callCenter, rules.tiers) / people
  return owns.map(() => share)
}

// A month that picked its own split keeps it; any other month splits in half.
export function monthRules(rules: PayrollRules, own: CallCenterSplit | undefined): PayrollRules {
  return own ? { ...rules, split: own } : rules
}

export function nextTier(count: number, tiers: Tier[]): { cases: number; price: number } | null {
  const ahead = sortedTiers(tiers).find((tier) => tier.from > count)
  return ahead ? { cases: ahead.from - count, price: ahead.price } : null
}

export type CaseKind = 'own' | 'referral' | 'shared'

export type CountedCase = { booking: Booking; kind: CaseKind; member: number | null }

export type MonthCases = { byMember: Map<number, CaseCounts>; callCenter: number; counted: CountedCase[] }

export function countCases(bookings: Booking[], members: Member[], referralCaseType: string | null): MonthCases {
  const owner = new Map(members.map((member) => [nameKey(member.notionName || member.name), member.id]))
  const byMember = new Map<number, CaseCounts>(members.map((member) => [member.id, { own: 0, referral: 0 }]))
  const referral = referralCaseType ? nameKey(referralCaseType) : null
  const counted: CountedCase[] = []
  let callCenter = 0
  for (const booking of bookings) {
    if (booking.outcome !== 'done') continue
    const member = owner.get(nameKey(caseOwner(booking) ?? '')) ?? null
    const counts = member === null ? undefined : byMember.get(member)
    if (referral && booking.caseType && nameKey(booking.caseType) === referral) {
      if (counts) counts.referral += 1
      counted.push({ booking, kind: 'referral', member })
    } else if (booking.source === 'callCenter') {
      callCenter += 1
      counted.push({ booking, kind: 'shared', member: null })
    } else {
      if (counts) counts.own += 1
      counted.push({ booking, kind: 'own', member })
    }
  }
  return { byMember, callCenter, counted }
}

export function statements(
  cases: Pick<MonthCases, 'byMember' | 'callCenter'>,
  members: Member[],
  rules: PayrollRules,
  extras: Map<number, Extras>,
): Statement[] {
  const owns = members.map((member) => cases.byMember.get(member.id)?.own ?? 0)
  const shares = callCenterShares(owns, cases.callCenter, rules)
  return members
    .map((member, index) => {
      const counts = cases.byMember.get(member.id) ?? { own: 0, referral: 0 }
      const commission = tierCommission(counts.own, rules.tiers)
      const callCenter = Math.round(shares[index] ?? 0)
      const referral = counts.referral * rules.referralPrice
      const memberExtras = extras.get(member.id) ?? NO_EXTRAS
      const total = member.baseSalary + commission + callCenter + referral + memberExtras.bonus + memberExtras.gift + memberExtras.eid
      return {
        member,
        cases: counts.own,
        referralCases: counts.referral,
        commission,
        callCenter,
        referral,
        salary: member.baseSalary,
        extras: memberExtras,
        total,
      }
    })
    .sort((a, b) => b.cases - a.cases || b.commission - a.commission)
}
