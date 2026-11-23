import { z } from 'zod'

const schema = z.object({
  DATABASE_URL: z.string().url(),
  PAYLOAD_SECRET: z.string().min(32),
  SITE_URL: z.string().url(),
  NOTION_TOKEN: z.string().min(1),
  NOTION_SCHEDULE_DATA_SOURCE_ID: z.string().uuid(),
  NOTION_CLOSURES_DATA_SOURCE_ID: z.string().uuid(),
  NOTION_PRICES_DATA_SOURCE_ID: z.string().uuid(),
  N8N_WEBHOOK_BASE: z.string().url(),
  N8N_WEBHOOK_SECRET: z.string().min(16),
})

export type Env = z.infer<typeof schema>

let cached: Env | undefined

export function getEnv(): Env {
  if (cached) return cached
  const parsed = schema.safeParse(process.env)
  if (!parsed.success) {
    const missing = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ')
    throw new Error(`Invalid environment: ${missing}`)
  }
  cached = parsed.data
  return cached
}
