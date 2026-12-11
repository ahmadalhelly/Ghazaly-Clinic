import type { Branch } from '@/domain/branch'
import type { Specialty } from '@/domain/procedure'

export type GuideAction = { kind: 'book'; label: string; procedure?: string } | { kind: 'link'; label: string; href: string } | { kind: 'noor'; label: string }

export type GuideTopic = { id: string; label: string; reply: string; action: GuideAction }

const SPECIALTY_TOPICS = 3
const REPLY_LIMIT = 150

function clip(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= REPLY_LIMIT) return flat
  return `${flat.slice(0, flat.lastIndexOf(' ', REPLY_LIMIT))}…`
}

function branchesReply(branches: Branch[]): string {
  const lines = branches.filter((branch) => branch.daysLabel).map((branch) => `${branch.name}: ${branch.daysLabel}`)
  return lines.length ? `مواعيد الكشف: ${lines.join(' · ')}. وأقرب ميعاد متاح بيظهر في الحجز.` : 'تفاصيل الفروع والمواعيد كلها في صفحة الفروع.'
}

export function guideTopics({ specialties, branches, withNoor }: { specialties: Specialty[]; branches: Branch[]; withNoor: boolean }): GuideTopic[] {
  const topics: GuideTopic[] = specialties.slice(0, SPECIALTY_TOPICS).map((specialty) => ({
    id: `specialty-${specialty.id}`,
    label: specialty.name,
    reply: clip(specialty.summary) || `${specialty.name} من التخصصات الأساسية عند د. الغزالي.`,
    action: { kind: 'book', label: 'احجز استشارة عنها', procedure: specialty.name },
  }))
  topics.push(
    { id: 'branches', label: 'المواعيد والفروع', reply: branchesReply(branches), action: { kind: 'link', label: 'شوف الفروع', href: '/#branches' } },
    { id: 'results', label: 'النتائج قبل وبعد', reply: 'جمعنا حالات حقيقية قبل وبعد لكل تخصص.', action: { kind: 'link', label: 'شوف النتائج', href: '/#results' } },
  )
  if (withNoor) topics.push({ id: 'noor', label: 'حاجة تانية', reply: 'اكتبلي سؤالك وأنا أرد عليك على طول.', action: { kind: 'noor', label: 'كلّم نور' } })
  return topics
}
