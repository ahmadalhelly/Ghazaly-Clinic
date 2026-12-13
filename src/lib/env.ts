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
  NOTION_EXPENSES_DATA_SOURCE_ID: z.string().uuid().default('2def0339-5721-815a-91df-000ba30d9bf3'),
  NOTION_FUNDING_DATA_SOURCE_ID: z.string().uuid().default('2def0339-5721-816e-b9e2-000b1a2eafb4'),
  // «Yearly summary»: each month's row sums the expense and income rows linked to it.
  NOTION_SUMMARY_DATA_SOURCE_ID: z.string().uuid().default('2def0339-5721-8191-918a-000ba159df5c'),
  N8N_WEBHOOK_BASE: z.string().url().optional().catch(undefined),
  N8N_WEBHOOK_SECRET: z.string().min(16).optional().catch(undefined),
  // Only on a fresh install: the one email allowed to create the first (owner) account. Unset closes first sign-up.
  FIRST_OWNER_EMAIL: z.string().email().toLowerCase().optional().catch(undefined),
  // Sent by deploy/backup.sh to record the nightly backup. Unset means the report endpoint is off.
  BACKUP_REPORT_SECRET: z.string().min(32).optional(),
  // Baked into the image at build time; tells the update page which commit is running.
  APP_VERSION: z
    .string()
    .regex(/^[0-9a-f]{40}$/)
    .optional()
    .catch(undefined),
  // Shared with deploy/update.sh on the host, which pulls the version the owner picked. Unset means updates from the dashboard are off.
  DEPLOY_AGENT_SECRET: z.string().min(32).optional().catch(undefined),
  // SHA-256 of the key that signs the Android app, comma separated when the key is rotated.
  ANDROID_CERT_SHA256: z
    .string()
    .optional()
    .transform((value) =>
      value
        ?.split(',')
        .map((entry) => entry.trim().toUpperCase())
        .filter(Boolean),
    )
    .pipe(
      z
        .array(z.string().regex(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/))
        .min(1)
        .optional(),
    )
    .catch(undefined),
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
