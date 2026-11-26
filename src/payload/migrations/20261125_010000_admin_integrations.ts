import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "integrations" ADD COLUMN "notion_token" varchar;
  ALTER TABLE "integrations" ADD COLUMN "n8n_webhook_base" varchar;
  ALTER TABLE "integrations" ADD COLUMN "n8n_webhook_secret" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "integrations" DROP COLUMN "notion_token";
  ALTER TABLE "integrations" DROP COLUMN "n8n_webhook_base";
  ALTER TABLE "integrations" DROP COLUMN "n8n_webhook_secret";`)
}
