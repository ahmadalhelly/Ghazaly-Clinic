import { createHash, randomBytes } from 'node:crypto'

import { z } from 'zod'

export const inviteToken = z.string().regex(/^[A-Za-z0-9_-]{32}$/)

export const newInviteToken = (): string => randomBytes(24).toString('base64url')

// Only the hash is looked up, so a leaked database row can't be turned back into a working link.
export const hashInviteToken = (token: string): string => createHash('sha256').update(token).digest('hex')

export const invitePath = (token: string): string => `/join/${token}`
