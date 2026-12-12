import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_payroll_call_center_split" ADD VALUE 'each';
  ALTER TABLE "payroll" ADD COLUMN "shared_cases" boolean DEFAULT true;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payroll" ALTER COLUMN "call_center_split" SET DATA TYPE text;
  UPDATE "payroll" SET "call_center_split" = 'own' WHERE "call_center_split" = 'each';
  ALTER TABLE "payroll" ALTER COLUMN "call_center_split" SET DEFAULT 'own'::text;
  DROP TYPE "public"."enum_payroll_call_center_split";
  CREATE TYPE "public"."enum_payroll_call_center_split" AS ENUM('higher', 'lower', 'own');
  ALTER TABLE "payroll" ALTER COLUMN "call_center_split" SET DEFAULT 'own'::"public"."enum_payroll_call_center_split";
  ALTER TABLE "payroll" ALTER COLUMN "call_center_split" SET DATA TYPE "public"."enum_payroll_call_center_split" USING "call_center_split"::"public"."enum_payroll_call_center_split";
  ALTER TABLE "payroll" DROP COLUMN "shared_cases";`)
}
