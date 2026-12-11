import type { Access, CollectionConfig, GlobalConfig, PayloadRequest } from 'payload'

import { gateFor } from '@/features/two-factor/two-factor-service'

type AdminAccess = NonNullable<NonNullable<CollectionConfig['access']>['admin']>

const COLLECTION_OPERATIONS = ['create', 'read', 'update', 'delete', 'readVersions', 'unlock'] as const
const GLOBAL_OPERATIONS = ['read', 'readVersions', 'update'] as const

// Payload's own default for an operation without a rule.
const signedIn: Access = ({ req }) => Boolean(req.user)

const checked = new WeakMap<PayloadRequest, Promise<boolean>>()

function passedSecondStep(req: PayloadRequest): Promise<boolean> {
  const user = req.user
  if (!user || user.collection !== 'users') return Promise.resolve(true)
  let result = checked.get(req)
  if (!result) {
    result = gateFor(req.payload, user).then((gate) => gate === 'open')
    checked.set(req, result)
  }
  return result
}

const asVisitor = <T extends { req: PayloadRequest }>(args: T): T => ({ ...args, req: { ...args.req, user: null } })

// The proxy is not the only door into Payload (REST paths it skips, server functions posted to any
// page), so every access rule checks the second step itself: until a session passes it, it gets
// exactly what a signed-out visitor gets.
function guard(access: Access = signedIn): Access {
  return async (args) => ((await passedSecondStep(args.req)) ? access(args) : access(asVisitor(args)))
}

function guardAdmin(access: AdminAccess | undefined): AdminAccess {
  return async (args) => {
    if (!(await passedSecondStep(args.req))) return false
    return access ? access(args) : true
  }
}

function forCollection(collection: CollectionConfig): CollectionConfig {
  const access = collection.access ?? {}
  const guarded = Object.fromEntries(COLLECTION_OPERATIONS.map((operation) => [operation, guard(access[operation])]))
  return { ...collection, access: { ...access, ...guarded, ...(collection.auth ? { admin: guardAdmin(access.admin) } : {}) } }
}

function forGlobal(global: GlobalConfig): GlobalConfig {
  const access = global.access ?? {}
  const guarded = Object.fromEntries(GLOBAL_OPERATIONS.map((operation) => [operation, guard(access[operation])]))
  return { ...global, access: { ...access, ...guarded } }
}

export function withSecondStep<T extends { collections: CollectionConfig[]; globals: GlobalConfig[] }>(config: T): T {
  return { ...config, collections: config.collections.map(forCollection), globals: config.globals.map(forGlobal) }
}
