import type { TextField } from 'payload'

import { decrypt, encrypt, isEncrypted } from '@/lib/secrets'

export const SECRET_MASK = '••••••••'

// API keys typed into the dashboard are stored encrypted and never sent back to the browser.
// Server code that needs the plain value reads the global with `context: { revealSecrets: true }`.
// Only used on top-level fields of the integrations global, which keeps the raw lookup below simple.
export function secretField(name: string, label: string, description?: string): TextField {
  return {
    name,
    label,
    type: 'text',
    admin: { description: description ?? 'اتحفظ متشفر. اكتب قيمة جديدة عشان تغيره، أو سيبه زي ما هو.' },
    hooks: {
      beforeChange: [
        async ({ value, req, global }) => {
          if (typeof value !== 'string' || value === '') return value
          if (value === SECRET_MASK && global) {
            const stored = await req.payload.db.findGlobal({ slug: global.slug, req })
            return (stored as Record<string, unknown> | null)?.[name]
          }
          return isEncrypted(value) ? value : encrypt(value, req.payload.secret)
        },
      ],
      afterRead: [
        ({ value, req, context }) => {
          if (typeof value !== 'string' || value === '') return value
          return context.revealSecrets === true ? decrypt(value, req.payload.secret) : SECRET_MASK
        },
      ],
    },
  }
}
