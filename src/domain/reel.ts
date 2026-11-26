export const REEL_PLACEMENTS = ['videos', 'specialty', 'results', 'doctor'] as const

export type ReelPlacement = (typeof REEL_PLACEMENTS)[number]

export const REEL_PLACEMENT_LABEL: Record<ReelPlacement, string> = {
  videos: 'قسم الفيديوهات',
  specialty: 'قسم العمليات',
  results: 'قسم النتائج',
  doctor: 'قسم عن الدكتور',
}

const SHORT_TITLE_LENGTH = 22

// The dial under the reels shows one pill per reel, so long captions are cut at a word before the limit.
export function shortReelTitle(title: string): string {
  const clean = title.replace(/[«»"]/g, '').replace(/\s+/g, ' ').trim()
  const sentence = clean.split(/[.،,:!?؟…]/)[0]?.trim() || clean
  if (sentence.length <= SHORT_TITLE_LENGTH) return sentence
  const cut = sentence.slice(0, SHORT_TITLE_LENGTH + 1)
  const space = cut.lastIndexOf(' ')
  return `${(space > 8 ? cut.slice(0, space) : cut.slice(0, SHORT_TITLE_LENGTH)).trim()}…`
}
