import type { CollectionConfig } from 'payload'

import { allow, publishedOrStaff } from './permissions'

export const contentAccess: CollectionConfig['access'] = {
  read: publishedOrStaff,
  create: allow('content'),
  update: allow('content'),
  delete: allow('publish'),
}
