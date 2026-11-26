export type NoorKnowledge = {
  specialties: { name: string; summary: string; procedures: string[] }[]
  branches: { name: string; place: string; daysLabel: string; hours: string; fee: number | null; online: boolean }[]
  canBook: boolean
}

export type NoorAction = { kind: 'book'; label: string; procedure?: string } | { kind: 'whatsapp'; label: string }

export type NoorReply = { text: string; action?: NoorAction; choices?: string[] }

const formatFee = (fee: number) => `${fee.toLocaleString('en-US')} جنيه`

function schedules(branches: NoorKnowledge['branches']): string {
  return branches.map((branch) => `${branch.name}${branch.place ? ` (${branch.place})` : ''}: ${branch.daysLabel} ${branch.hours}.`).join(' ')
}

function fees(branches: NoorKnowledge['branches']): string | null {
  const priced = branches.filter((branch): branch is typeof branch & { fee: number } => branch.fee !== null)
  if (priced.length === 0) return null
  return `سعر الكشف: ${priced.map((branch) => `${formatFee(branch.fee)} ${branch.online ? branch.name : `في ${branch.name}`}`).join('، و')}.`
}

// Answers come only from the clinic's live data; anything else goes to the team on WhatsApp.
export function noorReply(question: string, knowledge: NoorKnowledge): NoorReply {
  const q = question.trim()
  const book = (label: string, procedure?: string): NoorAction | undefined => (knowledge.canBook ? { kind: 'book', label, procedure } : undefined)

  const specialty = knowledge.specialties.find((entry) => q.includes(entry.name) || entry.procedures.some((title) => q.includes(title)))
  if (specialty) {
    return {
      text: `${specialty.summary} التكلفة بتتحدد بعد الكشف حسب الحالة.`,
      action: book(`احجز كشف ${specialty.name}`, specialty.name),
    }
  }
  if (/مناسب|اختار|محتار/.test(q)) {
    return { text: 'قولي المنطقة اللي حابب تحسنها، وأنا أقولك الإجراءات المتاحة ليها.', choices: knowledge.specialties.map((entry) => entry.name) }
  }
  if (/ميعاد|مواعيد|فرع|فروع|مكان|عنوان/.test(q) && knowledge.branches.length > 0) {
    return { text: schedules(knowledge.branches), action: book('احجز كشف') }
  }
  if (/سعر|تكلفة|بكام|كام/.test(q)) {
    const line = fees(knowledge.branches)
    if (line) return { text: `${line} أسعار العمليات بتتحدد بعد الكشف لأنها بتختلف من حالة للتانية.`, action: book('احجز كشف') }
  }
  if (/حجز|احجز/.test(q) && knowledge.canBook) {
    return { text: 'تمام، هفتحلك الحجز. اختار الفرع واليوم واكتب رقمك، والتأكيد هيوصلك على واتساب.', action: book('افتح الحجز') }
  }
  if (/صور|صورة/.test(q)) {
    return { text: 'الاستشارة بالصور بتكون على واتساب العيادة عشان خصوصيتك.', action: { kind: 'whatsapp', label: 'افتح واتساب' } }
  }
  return {
    text: 'السؤال ده محتاج حد من فريق العيادة يرد عليك. كلمهم على واتساب وهيردوا عليك في أقرب وقت.',
    action: { kind: 'whatsapp', label: 'كلم العيادة على واتساب' },
  }
}
