import { z } from 'zod'

const schema = z.object({
  DATABASE_URL: z.string().url(),
  PAYLOAD_SECRET: z.string().min(32),
  SITE_URL: z.string().url(),
  NOTION_TOKEN: z.string().optional(),
  NOTION_SCHEDULE_DATA_SOURCE_ID: z.string().uuid(),
  NOTION_CLOSURES_DATA_SOURCE_ID: z.string().uuid(),
  NOTION_PRICES_DATA_SOURCE_ID: z.string().uuid(),
  NOTION_BOOKING_MONTHS_DATA_SOURCE_ID: z.string().uuid().default('2def0339-5721-81cd-a4cd-000bba10dff4'),
  N8N_WEBHOOK_BASE: z.string().url().optional().catch(undefined),
  N8N_WEBHOOK_SECRET: z.string().min(16).optional().catch(undefined),
  // Sent by deploy/backup.sh to record the nightly backup. Unset means the report endpoint is off.
  BACKUP_REPORT_SECRET: z.string().min(32).optional(),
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

// Child processes (pg_dump, tar) get only PATH plus what the caller passes, never the app's secrets.
export function childProcessEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  return { NODE_ENV: process.env.NODE_ENV, PATH: process.env.PATH, ...extra }
}

export const isProduction = (): boolean => process.env.NODE_ENV === 'production'
