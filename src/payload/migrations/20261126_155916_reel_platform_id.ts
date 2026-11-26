import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reels" ADD COLUMN "platform_id" varchar;
  ALTER TABLE "_reels_v" ADD COLUMN "version_platform_id" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reels" DROP COLUMN "platform_id";
  ALTER TABLE "_reels_v" DROP COLUMN "version_platform_id";`)
}
