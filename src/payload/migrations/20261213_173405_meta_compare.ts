import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_integrations_meta_billing_scope" AS ENUM('auto', 'funding', 'charge', 'both');
  ALTER TYPE "public"."enum_users_revoked_permissions" ADD VALUE 'financeEdit' BEFORE 'reportsManage';
  ALTER TYPE "public"."enum_roles_permissions" ADD VALUE 'financeEdit' BEFORE 'reportsManage';
  ALTER TABLE "integrations" ADD COLUMN "meta_billing_scope" "enum_integrations_meta_billing_scope" DEFAULT 'auto';
  ALTER TABLE "integrations" ADD COLUMN "meta_ignore_fees" boolean DEFAULT true;
  ALTER TABLE "integrations" ADD COLUMN "meta_fee_limit" numeric DEFAULT 20;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "roles_permissions" WHERE "value" = 'financeEdit';
  DELETE FROM "users_revoked_permissions" WHERE "value" = 'financeEdit';
  ALTER TABLE "users_revoked_permissions" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_users_revoked_permissions";
  CREATE TYPE "public"."enum_users_revoked_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings', 'backups', 'performance', 'finance', 'reportsManage', 'payroll', 'presence');
  ALTER TABLE "users_revoked_permissions" ALTER COLUMN "value" SET DATA TYPE "public"."enum_users_revoked_permissions" USING "value"::"public"."enum_users_revoked_permissions";
  ALTER TABLE "roles_permissions" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_roles_permissions";
  CREATE TYPE "public"."enum_roles_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings', 'backups', 'performance', 'finance', 'reportsManage', 'payroll', 'presence');
  ALTER TABLE "roles_permissions" ALTER COLUMN "value" SET DATA TYPE "public"."enum_roles_permissions" USING "value"::"public"."enum_roles_permissions";
  ALTER TABLE "integrations" DROP COLUMN "meta_billing_scope";
  ALTER TABLE "integrations" DROP COLUMN "meta_ignore_fees";
  ALTER TABLE "integrations" DROP COLUMN "meta_fee_limit";
  DROP TYPE "public"."enum_integrations_meta_billing_scope";`)
}
