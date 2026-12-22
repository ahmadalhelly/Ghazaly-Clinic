'use server'

import { revalidatePath } from 'next/cache'
import type { GlobalSlug, ValidationError } from 'payload'
import { z } from 'zod'

import type { Permission } from '@/domain/permission'

import { can } from '../../access/permissions'
import { currentSession } from '../session'

const EDITABLE = {
  home: 'content',
  noor: 'noor',
  appearance: 'appearance',
  marketing: 'marketing',
  notifications: 'notifications',
  'site-settings': 'settings',
  'booking-settings': 'schedule',
  integrations: 'integrations',
  watermark: 'appearance',
  'report-targets': 'reportsManage',
  payroll: 'payroll',
} as const satisfies Partial<Record<GlobalSlug, Permission>>

type EditableGlobal = keyof typeof EDITABLE

const DRAFTABLE = new Set<EditableGlobal>(['home'])
const VERSIONED = new Set<EditableGlobal>(['home', 'noor', 'appearance', 'marketing', 'notifications', 'site-settings', 'booking-settings'])

const NAME = /^[a-zA-Z][a-zA-Z0-9]*$/
const PATH = /^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*){0,3}$/

const scalar = z.union([z.string().max(5000), z.number().finite(), z.boolean(), z.null()])
const row = z.record(z.string().regex(NAME), z.union([scalar, z.array(z.string().max(200)).max(50)]))

const changeSchema = z.object({
  slug: z.enum(Object.keys(EDITABLE) as [EditableGlobal, ...EditableGlobal[]]),
  path: z.string().regex(PATH),
  value: z.union([scalar, z.array(z.string().max(100)).max(50), z.array(row).max(60)]),
})

const inputSchema = z.object({ changes: z.array(changeSchema).min(1).max(100), publish: z.boolean() })

export type GlobalChange = z.infer<typeof changeSchema>
export type SaveResult = { ok: true } | { ok: false; error: string }

function nest(changes: GlobalChange[]): Record<string, unknown> {
  const data: Record<string, unknown> = {}
  for (const { path, value } of changes) {
    const keys = path.split('.')
    const leaf = keys.pop() as string
    let node = data
    for (const key of keys) {
      const next = node[key]
      node = (typeof next === 'object' && next !== null ? next : (node[key] = {})) as Record<string, unknown>
    }
    node[leaf] = value
  }
  return data
}

// By name: the build can hold two copies of Payload, and an error from the other copy fails instanceof.
const isValidationError = (error: unknown): error is ValidationError => error instanceof Error && error.name === 'ValidationError'

function describe(error: unknown): string {
  if (isValidationError(error)) {
    return error.data.errors.map((issue) => issue.message).join(' · ') || 'فيه خانة مش مظبوطة'
  }
  return 'ما اتحفظش. جرّب تاني بعد شوية.'
}

export async function saveGlobalChanges(raw: unknown): Promise<SaveResult> {
  const parsed = inputSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'البيانات اللي اتبعتت مش مظبوطة' }

  const { payload, user } = await currentSession()
  const bySlug = new Map<EditableGlobal, GlobalChange[]>()
  for (const change of parsed.data.changes) bySlug.set(change.slug, [...(bySlug.get(change.slug) ?? []), change])

  for (const slug of bySlug.keys()) {
    if (!can(user, EDITABLE[slug])) return { ok: false, error: 'مش مسموح لك تعدّل الجزء ده' }
    if (DRAFTABLE.has(slug) && parsed.data.publish && !can(user, 'publish')) return { ok: false, error: 'النشر محتاج صلاحية النشر. احفظها مسودة.' }
  }

  try {
    for (const [slug, changes] of bySlug) {
      await payload.updateGlobal({
        slug,
        data: nest(changes),
        depth: 0,
        locale: 'ar',
        draft: DRAFTABLE.has(slug) ? !parsed.data.publish : undefined,
        overrideAccess: false,
        user,
      })
    }
  } catch (error) {
    payload.logger.warn({ msg: 'admin global save failed', error: String(error) })
    return { ok: false, error: describe(error) }
  }

  revalidatePath('/', 'layout')
  return { ok: true }
}

const restoreInput = z.object({
  slug: z.enum(Object.keys(EDITABLE) as [EditableGlobal, ...EditableGlobal[]]),
  versionId: z.string().regex(/^\d{1,12}$|^[0-9a-f]{24}$/i),
})

export async function restoreGlobalVersion(formData: FormData): Promise<void> {
  const parsed = restoreInput.safeParse(Object.fromEntries(formData))
  if (!parsed.success || !VERSIONED.has(parsed.data.slug)) throw new Error('النسخة دي مش موجودة')
  const { payload, user } = await currentSession()
  const { slug, versionId } = parsed.data
  if (!can(user, EDITABLE[slug])) throw new Error('مش مسموح لك ترجّع الجزء ده')
  if (DRAFTABLE.has(slug) && !can(user, 'publish')) throw new Error('الرجوع لنسخة قديمة بينشرها، ومحتاج صلاحية النشر')
  await payload.restoreGlobalVersion({ slug, id: versionId, depth: 0, overrideAccess: false, user })
  revalidatePath('/', 'layout')
}
