import { nextTier, type CallCenterSplit, type Statement, type Tier } from './commission'

export type Lines = { callCenter: boolean; referral: boolean; bonus: boolean; gift: boolean; eid: boolean }

const monthFormat = new Intl.DateTimeFormat('ar-EG', { month: 'long', timeZone: 'UTC' })

export function monthName(month: string): string {
  return monthFormat.format(new Date(`${month}-15T00:00:00Z`))
}

export const money = (value: number) => `${Math.round(value).toLocaleString('en-US')} ج.م`

export const SPLIT_NAMES: Record<CallCenterSplit, string> = {
  own: 'مناصفة',
  each: 'حالة مستقلة',
  higher: 'شريحة الأعلى',
  lower: 'شريحة الأقل',
}

// Told to each member next to her numbers, so she knows how the month counted the shared cases.
export const shareMethodLine = (split: CallCenterSplit) => `طريقة احتساب حالات الشير: ${SPLIT_NAMES[split]}`

const MORNING_WORDS = [
  'صباح الفل! النهارده يومك، كل مكالمة ممكن تبقى حالة جديدة',
  'يا صباح الإنجازات، الشهر لسه في أوله والشرايح مستنياكي',
  'صباح النشاط! ابتسامتك في الرد نص الحجز',
  'صباح الخير يا بطلة، خلّي النهارده أحسن من امبارح ولو بحالة واحدة',
  'صباح الورد! العميل اللي اتردد امبارح ممكن يحجز النهارده',
  'يلا بينا! كل حالة بتقرّبك من الشريحة اللي بعدها',
  'صباح السعادة، إنتي فارقة مع كل مريض بتردّي عليه',
]

// Same words all day for the same person, a different line tomorrow.
export function morningWords(day: string, memberId: number): string {
  const seed = [...day].reduce((sum, char) => sum + char.charCodeAt(0), memberId)
  return MORNING_WORDS[seed % MORNING_WORDS.length] ?? MORNING_WORDS[0] ?? ''
}

export function stripText(ranked: Statement[], memberId: number, tiers: Tier[]): string {
  const leader = ranked[0]
  if (!leader || leader.cases === 0) return 'الشهر لسه بادئ والملعب مفتوح، أول حالة تتسجل تاخد الصدارة'
  const own = ranked.find((row) => row.member.id === memberId)
  const ahead = nextTier(own?.cases ?? 0, tiers)
  const tierLine = ahead
    ? ` · فاضلك ${ahead.cases} ${ahead.cases === 1 ? 'حالة' : 'حالات'} وتدخلي شريحة ${money(ahead.price)}`
    : ' · إنتي في أعلى شريحة!'
  if (own && own.member.id === leader.member.id) return `عاااش يا ${leader.member.name}! إنتي في الصدارة بـ ${leader.cases} حالة${tierLine}`
  const gap = leader.cases - (own?.cases ?? 0)
  return `${leader.member.name} في الصدارة بـ ${leader.cases} حالة، وإنتي وراها بـ ${gap} بس، يلا الحقيها${tierLine}`
}

type Line = { label: string; value: number }

// A hidden line still gets paid: it is folded into one «other additions» line so the total always matches the real pay.
export function visibleLines(statement: Statement, lines: Lines): Line[] {
  const optional = [
    { label: 'نصيبك من حالات الشير', value: statement.callCenter, shown: lines.callCenter },
    { label: `حالات الريفيرال (${statement.referralCases})`, value: statement.referral, shown: lines.referral },
    { label: 'مكافأة', value: statement.extras.bonus, shown: lines.bonus },
    { label: 'هدية', value: statement.extras.gift, shown: lines.gift },
    { label: 'عيدية', value: statement.extras.eid, shown: lines.eid },
  ].filter((line) => line.value > 0)
  const hidden = optional.filter((line) => !line.shown).reduce((sum, line) => sum + line.value, 0)
  return [
    { label: 'المرتب الأساسي', value: statement.salary },
    { label: `كوميشن ${statement.cases} حالة`, value: statement.commission },
    ...optional.filter((line) => line.shown).map(({ label, value }) => ({ label, value })),
    ...(hidden > 0 ? [{ label: 'إضافات تانية', value: hidden }] : []),
  ]
}

export function achievementText(statement: Statement, lines: Lines, month: string, leader: boolean, shareMethod: string | null = null): string {
  const opening = leader
    ? `عاااش يا ${statement.member.name}! إنتي بطلة ${monthName(month)}`
    : `برافو يا ${statement.member.name} على شغلك في ${monthName(month)}`
  const details = visibleLines(statement, lines).map((line) => `- ${line.label}: ${money(line.value)}`)
  return [
    opening,
    `قفلتي ${statement.cases} حالة الشهر ده.`,
    ...details,
    `الإجمالي: ${money(statement.total)}`,
    ...(shareMethod ? [shareMethod] : []),
  ].join('\n')
}
