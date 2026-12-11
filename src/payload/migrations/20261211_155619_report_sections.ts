import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_roles_permissions" ADD VALUE 'performance' BEFORE 'finance';
    ALTER TYPE "public"."enum_roles_permissions" ADD VALUE 'reportsManage';
    ALTER TYPE "public"."enum_users_revoked_permissions" ADD VALUE 'performance' BEFORE 'finance';
    ALTER TYPE "public"."enum_users_revoked_permissions" ADD VALUE 'reportsManage';
    CREATE TABLE "report_targets" (
      "id" serial PRIMARY KEY NOT NULL,
      "monthly_bookings" numeric,
      "attendance_rate" numeric,
      "monthly_operations" numeric,
      "monthly_budget" numeric,
      "updated_at" timestamp(3) with time zone,
      "created_at" timestamp(3) with time zone
    );
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DROP TABLE "report_targets" CASCADE;
    DELETE FROM "roles_permissions" WHERE "value" IN ('performance', 'reportsManage');
    DELETE FROM "users_revoked_permissions" WHERE "value" IN ('performance', 'reportsManage');
    ALTER TABLE "roles_permissions" ALTER COLUMN "value" SET DATA TYPE text;
    DROP TYPE "public"."enum_roles_permissions";
    CREATE TYPE "public"."enum_roles_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings', 'backups', 'finance');
    ALTER TABLE "roles_permissions" ALTER COLUMN "value" SET DATA TYPE "public"."enum_roles_permissions" USING "value"::"public"."enum_roles_permissions";
    ALTER TABLE "users_revoked_permissions" ALTER COLUMN "value" SET DATA TYPE text;
    DROP TYPE "public"."enum_users_revoked_permissions";
    CREATE TYPE "public"."enum_users_revoked_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings', 'backups', 'finance');
    ALTER TABLE "users_revoked_permissions" ALTER COLUMN "value" SET DATA TYPE "public"."enum_users_revoked_permissions" USING "value"::"public"."enum_users_revoked_permissions";
  `)
}
