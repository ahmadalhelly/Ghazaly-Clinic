import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reels" ADD COLUMN "publish_at" timestamp(3) with time zone;
  ALTER TABLE "_reels_v" ADD COLUMN "version_publish_at" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "reels" DROP COLUMN "publish_at";
  ALTER TABLE "_reels_v" DROP COLUMN "version_publish_at";`)
}
