import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionConfig,
  GlobalAfterChangeHook,
  GlobalConfig,
  PayloadRequest,
} from 'payload'

import { logger } from '@/lib/logger'

type Entry = {
  operation: 'create' | 'update' | 'publish' | 'delete'
  target: string
  targetLabel: string
  docId?: string
  docTitle?: string
  fields?: string[]
}

const UNTRACKED = new Set(['audit-entries', 'login-events', 'alerts', 'backup-runs', 'deployments', 'booking-drafts', 'visits'])

const BOOKKEEPING = new Set([
  'id',
  'updatedAt',
  'createdAt',
  '_status',
  'sessions',
  'twoFactor',
  'hash',
  'salt',
  'loginAttempts',
  'lockUntil',
  'tokenHash',
  'sealedToken',
])

const labelOf = (label: unknown, fallback: string): string => {
  if (typeof label === 'string') return label
  if (label && typeof label === 'object' && 'ar' in label && typeof label.ar === 'string') return label.ar
  return fallback
}

export function changedFields(before: Record<string, unknown> | undefined, after: Record<string, unknown>): string[] {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after)])
  return [...keys].filter((key) => !BOOKKEEPING.has(key) && JSON.stringify(before?.[key] ?? null) !== JSON.stringify(after[key] ?? null)).slice(0, 40)
}

async function write(req: PayloadRequest, entry: Entry): Promise<void> {
  if (!req.user || req.user.collection !== 'users' || req.context.skipAudit) return
  try {
    await req.payload.create({
      collection: 'audit-entries',
      data: { ...entry, user: req.user.id },
      overrideAccess: true,
      req,
      context: { skipAudit: true },
    })
  } catch {
    logger.warn('could not record a change', { target: entry.target })
  }
}

function titleOf(doc: Record<string, unknown>, useAsTitle: string | undefined): string | undefined {
  const value = useAsTitle ? doc[useAsTitle] : undefined
  return typeof value === 'string' || typeof value === 'number' ? String(value).slice(0, 120) : undefined
}

function forCollection(config: CollectionConfig): CollectionConfig {
  if (UNTRACKED.has(config.slug)) return config
  const targetLabel = labelOf(config.labels?.plural, config.slug)
  const afterChange: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req }) => {
    const published = doc._status === 'published' && previousDoc?._status !== 'published'
    const fields = changedFields(operation === 'create' ? undefined : previousDoc, doc)
    if (operation === 'update' && fields.length === 0 && !published) return doc
    await write(req, {
      operation: published ? 'publish' : operation,
      target: config.slug,
      targetLabel,
      docId: String(doc.id),
      docTitle: titleOf(doc, config.admin?.useAsTitle),
      fields,
    })
    return doc
  }
  const afterDelete: CollectionAfterDeleteHook = async ({ doc, id, req }) => {
    await write(req, { operation: 'delete', target: config.slug, targetLabel, docId: String(id), docTitle: titleOf(doc, config.admin?.useAsTitle) })
  }
  return {
    ...config,
    hooks: {
      ...config.hooks,
      afterChange: [...(config.hooks?.afterChange ?? []), afterChange],
      afterDelete: [...(config.hooks?.afterDelete ?? []), afterDelete],
    },
  }
}

function forGlobal(config: GlobalConfig): GlobalConfig {
  const targetLabel = labelOf(config.label, config.slug)
  const afterChange: GlobalAfterChangeHook = async ({ doc, previousDoc, req }) => {
    const fields = changedFields(previousDoc, doc)
    const published = doc._status === 'published' && previousDoc?._status !== 'published'
    if (fields.length > 0 || published) await write(req, { operation: published ? 'publish' : 'update', target: config.slug, targetLabel, fields })
    return doc
  }
  return { ...config, hooks: { ...config.hooks, afterChange: [...(config.hooks?.afterChange ?? []), afterChange] } }
}

// Records who changed what in every collection and global, without the values themselves.
export function withAuditTrail<T extends { collections: CollectionConfig[]; globals: GlobalConfig[] }>(config: T): T {
  return { ...config, collections: config.collections.map(forCollection), globals: config.globals.map(forGlobal) }
}
