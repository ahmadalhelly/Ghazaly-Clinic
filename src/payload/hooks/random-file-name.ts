import { randomBytes } from 'node:crypto'
import path from 'node:path'

import type { CollectionBeforeOperationHook } from 'payload'

// Files are served by name, so a patient's photo must not be found by guessing what the phone called it.
export const randomFileName: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  const file = req.file
  if ((operation !== 'create' && operation !== 'update') || !file?.name) return args
  const extension = path.extname(file.name).toLowerCase()
  req.file = { ...file, name: `${randomBytes(12).toString('hex')}${/^\.[a-z0-9]{1,5}$/.test(extension) ? extension : ''}` }
  return args
}
