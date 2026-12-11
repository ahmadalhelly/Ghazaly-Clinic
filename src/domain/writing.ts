export const WRITING_TASKS = ['polish', 'shorten', 'toEnglish', 'toArabic', 'seo', 'slug'] as const
export type WritingTask = (typeof WRITING_TASKS)[number]

export const WRITING_TASK_LABEL: Record<WritingTask, string> = {
  polish: 'حسّن الصياغة',
  shorten: 'اختصر',
  toEnglish: 'ترجم للإنجليزي',
  toArabic: 'ترجم للعربي',
  seo: 'عنوان ووصف لجوجل',
  slug: 'رابط الصفحة',
}

export const WRITING_MODELS = ['opus', 'sonnet', 'haiku'] as const
export type WritingModel = (typeof WRITING_MODELS)[number]

export const WRITING_MODEL_NAME: Record<WritingModel, string> = { opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku' }

export const WRITING_MODEL_LABEL: Record<WritingModel, string> = {
  opus: 'Opus · الأدق',
  sonnet: 'Sonnet · أسرع',
  haiku: 'Haiku · الأرخص',
}

export const WRITING_TEXT_LIMIT = 6000

export type WritingPart = { label: string; value: string }

export type WritingResult =
  | { ok: true; parts: WritingPart[] }
  | { ok: false; reason: 'invalid' | 'missingKey' | 'rejectedKey' | 'refused' | 'tooLong' | 'busy' | 'failed' }
