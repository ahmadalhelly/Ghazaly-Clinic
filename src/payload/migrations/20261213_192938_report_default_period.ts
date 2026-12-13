import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_report_targets_default_period" AS ENUM('1', 'last', '3', '6', '12');
  ALTER TABLE "report_targets" ADD COLUMN "default_period" "enum_report_targets_default_period" DEFAULT '1';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "report_targets" DROP COLUMN "default_period";
  DROP TYPE "public"."enum_report_targets_default_period";`)
}
