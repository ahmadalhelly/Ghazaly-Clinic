export const REEL_PLACEMENTS = ['videos', 'specialty', 'results', 'doctor'] as const

export type ReelPlacement = (typeof REEL_PLACEMENTS)[number]

export const REEL_PLACEMENT_LABEL: Record<ReelPlacement, string> = {
  videos: 'قسم الفيديوهات',
  specialty: 'قسم العمليات',
  results: 'قسم النتائج',
  doctor: 'قسم عن الدكتور',
}
