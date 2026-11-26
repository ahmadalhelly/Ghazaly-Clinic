import { APIError, type PayloadRequest } from 'payload'

import { can } from '../access/permissions'

type Args = { data: Record<string, unknown>; req: PayloadRequest }

// Shared by collections and globals, so it takes only the arguments both hook types pass.
export function requirePublishPermission({ data, req }: Args): Record<string, unknown> {
  // Seed migrations run without a user; the flag can only be set from server code, never over HTTP.
  if (req.context.seed === true) return data
  if (data._status === 'published' && !can(req.user, 'publish')) {
    throw new APIError('النشر محتاج صلاحية «نشر المحتوى». احفظها مسودة وحد من الفريق ينشرها.', 403)
  }
  return data
}
