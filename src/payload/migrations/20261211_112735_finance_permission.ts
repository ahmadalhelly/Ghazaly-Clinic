import {
  type MigrateDownArgs,
  type MigrateUpArgs,
  sql,
} from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_roles_permissions" ADD VALUE 'finance';
    ALTER TYPE "public"."enum_users_revoked_permissions" ADD VALUE 'finance';
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DELETE FROM "roles_permissions" WHERE "value" = 'finance';
    DELETE FROM "users_revoked_permissions" WHERE "value" = 'finance';
    ALTER TABLE "roles_permissions" ALTER COLUMN "value" SET DATA TYPE text;
    DROP TYPE "public"."enum_roles_permissions";
    CREATE TYPE "public"."enum_roles_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings', 'backups');
    ALTER TABLE "roles_permissions" ALTER COLUMN "value" SET DATA TYPE "public"."enum_roles_permissions" USING "value"::"public"."enum_roles_permissions";
    ALTER TABLE "users_revoked_permissions" ALTER COLUMN "value" SET DATA TYPE text;
    DROP TYPE "public"."enum_users_revoked_permissions";
    CREATE TYPE "public"."enum_users_revoked_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings', 'backups');
    ALTER TABLE "users_revoked_permissions" ALTER COLUMN "value" SET DATA TYPE "public"."enum_users_revoked_permissions" USING "value"::"public"."enum_users_revoked_permissions";
  `);
}
